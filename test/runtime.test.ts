import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, it } from "node:test";
import {
  downloadFile,
  findOllamaBinary,
  hasOllamaModel,
  isLocalOllamaUrl,
  platformAsset,
  pullOllamaModel,
} from "../src/runtime/ollama.js";

const servers: Server[] = [];

afterEach(async () => {
  while (servers.length > 0) {
    const server = servers.pop()!;
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
  delete process.env.XEVION_OLLAMA_BIN;
});

async function start(handler: (req: IncomingMessage, res: ServerResponse) => void): Promise<string> {
  const server = createServer(handler);
  servers.push(server);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}

describe("runtime ollama", () => {
  it("sceglie l'asset giusto per piattaforma", () => {
    assert.equal(platformAsset("darwin", "arm64"), "ollama-darwin.tgz");
    assert.equal(platformAsset("darwin", "x64"), "ollama-darwin.tgz");
    assert.equal(platformAsset("linux", "x64"), "ollama-linux-amd64.tar.zst");
    assert.equal(platformAsset("linux", "arm64"), "ollama-linux-arm64.tar.zst");
    assert.equal(platformAsset("win32", "x64"), "ollama-windows-amd64.zip");
    assert.equal(platformAsset("win32", "arm64"), "ollama-windows-arm64.zip");
    assert.throws(() => platformAsset("freebsd", "x64"));
  });

  it("riconosce solo endpoint locali", () => {
    assert.equal(isLocalOllamaUrl(undefined), true);
    assert.equal(isLocalOllamaUrl("http://127.0.0.1:11434"), true);
    assert.equal(isLocalOllamaUrl("http://localhost:11434"), true);
    assert.equal(isLocalOllamaUrl("http://[::1]:11434"), true);
    assert.equal(isLocalOllamaUrl("https://api.openai.com/v1"), false);
    assert.equal(isLocalOllamaUrl("non-url"), false);
  });

  it("usa il binario indicato da XEVION_OLLAMA_BIN", () => {
    process.env.XEVION_OLLAMA_BIN = process.execPath;
    const runtime = findOllamaBinary();
    assert.equal(runtime?.binary, process.execPath);
    assert.equal(runtime?.source, "override");
  });

  it("legge i modelli installati da /api/tags", async () => {
    const base = await start((_req, res) => {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ models: [{ name: "qwen2.5-coder:7b" }] }));
    });
    assert.equal(await hasOllamaModel(base, "qwen2.5-coder:7b"), true);
    assert.equal(await hasOllamaModel(base, "llama3.2:3b"), false);
  });

  it("segue il progresso di /api/pull", async () => {
    let requestedModel = "";
    const base = await start((req, res) => {
      let body = "";
      req.on("data", (chunk) => {
        body += chunk;
      });
      req.on("end", () => {
        requestedModel = (JSON.parse(body) as { model: string }).model;
        res.writeHead(200, { "content-type": "application/x-ndjson" });
        res.write(`${JSON.stringify({ status: "pulling manifest" })}\n`);
        res.write(`${JSON.stringify({ status: "downloading", total: 100, completed: 50 })}\n`);
        res.write(`${JSON.stringify({ status: "success" })}\n`);
        res.end();
      });
    });
    const progress: string[] = [];
    await pullOllamaModel(base, "qwen2.5-coder:7b", (line) => progress.push(line));
    assert.equal(requestedModel, "qwen2.5-coder:7b");
    assert.ok(progress.some((line) => line.includes("Modello qwen2.5-coder:7b pronto")));
  });

  it("scarica un file e riporta il progresso", async () => {
    const payload = Buffer.from("xevion-runtime-test".repeat(100));
    const base = await start((_req, res) => {
      res.writeHead(200, { "content-length": String(payload.length) });
      res.end(payload);
    });
    const dir = mkdtempSync(join(tmpdir(), "xevion-download-"));
    const dest = join(dir, "asset.tgz");
    const progress: string[] = [];
    try {
      await downloadFile(`${base}/asset.tgz`, dest, (line) => progress.push(line));
      assert.deepEqual(readFileSync(dest), payload);
      assert.ok(progress.some((line) => line.includes("Scarico asset.tgz")));
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("rimuove il file parziale se il download è incompleto", async () => {
    const base = await start((_req, res) => {
      res.writeHead(200, { "content-length": "1000" });
      res.write("corto");
      setTimeout(() => res.destroy(), 50);
    });
    const dir = mkdtempSync(join(tmpdir(), "xevion-download-"));
    const dest = join(dir, "asset.tgz");
    try {
      await assert.rejects(() => downloadFile(`${base}/asset.tgz`, dest), /Download incompleto/);
      assert.equal(existsSync(`${dest}.part`), false);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
