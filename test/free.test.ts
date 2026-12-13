import assert from "node:assert/strict";
import { mkdtempSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, afterEach, describe, it } from "node:test";
import { parseArgs } from "../src/cli/args.js";
import { configSchema } from "../src/config/schema.js";
import { findPreset, getPreset, PRESETS } from "../src/providers/presets.js";
import { parseOllamaModels, parseOpenAIModels, parseOpenRouterModels } from "../src/providers/catalog.js";
import { fetchWithRetry, looksLikeToolsUnsupported, retryDelayMs, ToolsUnsupportedError } from "../src/providers/http.js";
import { openAICompatibleProvider } from "../src/providers/openai-compatible.js";
import { removeKey, resolveApiKey, saveKey, storedProviders } from "../src/auth/store.js";
import { parseToolEnvelope, toPlainChat } from "../src/core/fallback.js";
import { runLoop } from "../src/core/loop.js";
import { readTool } from "../src/tools/read.js";
import { editTool } from "../src/tools/edit.js";
import { lineDiff } from "../src/tools/diff.js";
import { defaultPolicy } from "../src/permissions/policy.js";
import { detectHardware } from "../src/local/hardware.js";
import { redact, registerSecret } from "../src/security/redact.js";
import type { Message, Provider, ProviderEvent, StreamOptions, ToolParam } from "../src/providers/types.js";

const servers: Server[] = [];
afterEach(async () => {
  while (servers.length) {
    const server = servers.pop()!;
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

async function serve(handler: Parameters<typeof createServer>[1]): Promise<string> {
  const server = createServer(handler);
  servers.push(server);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}

describe("provider gratuiti", () => {
  it("ogni preset e' coerente", () => {
    const ids = new Set<string>();
    for (const preset of PRESETS) {
      assert.ok(!ids.has(preset.id), `id duplicato ${preset.id}`);
      ids.add(preset.id);
      assert.doesNotThrow(() => new URL(preset.baseUrl));
      assert.ok(preset.defaultModel.length > 0);
      if (!preset.local && preset.id !== "custom") assert.ok(preset.apiKeyEnv, `${preset.id} senza apiKeyEnv`);
    }
    assert.ok(PRESETS.filter((preset) => preset.free && !preset.local).length >= 4, "servono almeno 4 provider cloud gratuiti");
  });

  it("accetta i vecchi id di configurazione", () => {
    assert.equal(configSchema.parse({ provider: "openai-compatible" }).provider, "custom");
    assert.equal(configSchema.parse({ provider: "google" }).provider, "gemini");
    assert.equal(configSchema.parse({}).provider, "ollama");
    assert.throws(() => configSchema.parse({ provider: "inesistente" }));
    assert.equal(findPreset("openai-compatible")?.id, "custom");
    assert.throws(() => getPreset("boh"));
  });

  it("filtra i modelli gratuiti di OpenRouter e il supporto tool", () => {
    const models = parseOpenRouterModels({
      data: [
        { id: "a/free:free", pricing: { prompt: "0", completion: "0" }, supported_parameters: ["tools"], context_length: 1000 },
        { id: "b/paid", pricing: { prompt: "0.000001", completion: "0.000002" }, supported_parameters: [] },
        { id: "c/notools:free", pricing: { prompt: "0", completion: "0" }, supported_parameters: ["temperature"] },
      ],
    });
    assert.deepEqual(
      models.map((model) => [model.id, model.free, model.tools]),
      [
        ["a/free:free", true, true],
        ["b/paid", false, false],
        ["c/notools:free", true, false],
      ],
    );
  });

  it("normalizza gli elenchi OpenAI e Ollama", () => {
    assert.equal(parseOpenAIModels({ data: [{ id: "models/gemini-2.5-flash" }] }, true)[0].id, "gemini-2.5-flash");
    assert.equal(parseOllamaModels({ models: [{ name: "qwen2.5:3b" }] })[0].tools, true);
  });

  it("suggerisce un modello locale gia' installato", () => {
    assert.equal(detectHardware(["qwen2.5:3b"]).suggestedModel, "qwen2.5:3b");
  });
});

describe("argomenti", () => {
  it("riconosce comandi, sottocomandi e prompt", () => {
    assert.equal(parseArgs(["run", "fai", "x"]).prompt, "fai x");
    const auth = parseArgs(["auth", "login", "groq"]);
    assert.equal(auth.command, "auth");
    assert.deepEqual(auth.rest, ["login", "groq"]);
    const models = parseArgs(["models", "--free", "-p", "openrouter"]);
    assert.equal(models.command, "models");
    assert.equal(models.free, true);
    assert.equal(models.provider, "openrouter");
    assert.equal(parseArgs(["spiega", "il", "codice"]).prompt, "spiega il codice");
    assert.throws(() => parseArgs(["--model"]));
    assert.throws(() => parseArgs(["--boh"]));
  });
});

describe("limiti dei piani gratuiti", () => {
  it("riconosce i modelli senza tool calling", () => {
    assert.ok(looksLikeToolsUnsupported(404, '{"error":{"message":"No endpoints found that support tool use."}}'));
    assert.ok(looksLikeToolsUnsupported(400, '{"error":"registry.ollama.ai/library/gemma2:2b does not support tools"}'));
    assert.ok(!looksLikeToolsUnsupported(429, "rate limited"));
    assert.ok(!looksLikeToolsUnsupported(404, "model not found"));
  });

  it("calcola l'attesa da retry-after", () => {
    const response = new Response(null, { status: 429, headers: { "retry-after": "2" } });
    assert.equal(retryDelayMs(response, 0, 30000), 2000);
    assert.equal(retryDelayMs(undefined, 3, 5000), 5000);
  });

  it("riprova dopo un 429 e poi riesce", async () => {
    let calls = 0;
    const base = await serve((_req, res) => {
      calls += 1;
      if (calls === 1) {
        res.writeHead(429, { "retry-after": "0" });
        res.end("slow down");
        return;
      }
      res.writeHead(200);
      res.end("ok");
    });
    const notices: string[] = [];
    const response = await fetchWithRetry(base, {}, { onRetry: (text) => notices.push(text) });
    assert.equal(await response.text(), "ok");
    assert.equal(calls, 2);
    assert.ok(notices[0].includes("limite"));
  });

  it("non riprova su errori definitivi", async () => {
    let calls = 0;
    const base = await serve((_req, res) => {
      calls += 1;
      res.writeHead(401);
      res.end("bad key");
    });
    await assert.rejects(() => fetchWithRetry(base, {}), /Chiave mancante/);
    assert.equal(calls, 1);
  });

  it("l'adapter segnala i modelli senza tool", async () => {
    const base = await serve((_req, res) => {
      res.writeHead(404, { "content-type": "application/json" });
      res.end('{"error":{"message":"No endpoints found that support tool use."}}');
    });
    const stream = openAICompatibleProvider.stream([{ role: "user", content: "x" }], [{ name: "read", description: "", parameters: {} }], {
      model: "m",
      baseUrl: base,
    });
    await assert.rejects(async () => {
      for await (const _event of stream) void _event;
    }, ToolsUnsupportedError);
  });
});

describe("chiavi salvate", () => {
  const dir = mkdtempSync(join(tmpdir(), "xevion-auth-"));
  process.env.XEVION_AUTH_FILE = join(dir, "auth.json");
  after(() => {
    delete process.env.XEVION_AUTH_FILE;
    rmSync(dir, { recursive: true, force: true });
  });

  it("salva con permessi 600 e la variabile d'ambiente vince", () => {
    delete process.env.GROQ_API_KEY;
    saveKey("groq", "gsk_test_1234567890");
    assert.deepEqual(storedProviders(), ["groq"]);
    assert.equal(resolveApiKey("groq").key, "gsk_test_1234567890");
    assert.equal(resolveApiKey("groq").source, "file");
    if (process.platform !== "win32") assert.equal(statSync(process.env.XEVION_AUTH_FILE!).mode & 0o777, 0o600);
    process.env.GROQ_API_KEY = "gsk_from_env_0000000";
    assert.equal(resolveApiKey("groq").source, "env");
    delete process.env.GROQ_API_KEY;
    assert.equal(removeKey("groq"), true);
    assert.equal(resolveApiKey("groq").source, "none");
  });

  it("oscura le chiavi registrate", () => {
    registerSecret("segretissimo-123456");
    assert.equal(redact("chiave segretissimo-123456"), "chiave [REDACTED]");
  });
});

describe("fallback testuale", () => {
  it("converte la cronologia in chat semplice", () => {
    const plain = toPlainChat([
      { role: "assistant", content: "", toolCalls: [{ id: "1", name: "read", arguments: { path: "a" } }] },
      { role: "tool", name: "read", toolCallId: "1", content: "ciao" },
    ]);
    assert.equal(plain[0].role, "assistant");
    assert.ok(plain[0].content.includes("```xevion-tool"));
    assert.equal(plain[1].role, "user");
    assert.ok(plain[1].content.startsWith("Risultato del tool read"));
  });

  it("non scambia JSON qualunque per una chiamata", () => {
    assert.equal(parseToolEnvelope('```json\n{"name":"pkg"}\n```').calls.length, 0);
  });

  it("passa al fallback quando il provider rifiuta i tool", async () => {
    const cwd = mkdtempSync(join(tmpdir(), "xevion-fb-"));
    writeFileSync(join(cwd, "a.txt"), "contenuto");
    const seen: Array<{ tools: number; roles: string[] }> = [];
    let call = 0;
    const provider: Provider = {
      id: "fake",
      async *stream(messages: Message[], tools: ToolParam[], _opts: StreamOptions): AsyncIterable<ProviderEvent> {
        seen.push({ tools: tools.length, roles: messages.map((message) => message.role) });
        call += 1;
        if (call === 1) throw new ToolsUnsupportedError("no tools");
        if (call === 2) {
          yield { type: "delta", text: '```xevion-tool\n{"tool":"read","arguments":{"path":"a.txt"}}\n```' };
          return;
        }
        yield { type: "delta", text: "letto" };
      },
    };
    try {
      const result = await runLoop({
        provider,
        cwd,
        messages: [{ role: "system", content: "s" }, { role: "user", content: "leggi" }],
        tools: [readTool],
        policy: defaultPolicy(),
        model: "m",
        maxSteps: 5,
        contextMessages: 20,
        ask: async () => false,
        emit: () => undefined,
      });
      assert.equal(result.fallbackActivated, true);
      assert.equal(seen[1].tools, 0, "in fallback non si inviano tool");
      assert.ok(!seen[2].roles.includes("tool"), "in fallback niente messaggi con ruolo tool");
      assert.ok(result.messages[0].content.includes("Tool disponibili"));
      assert.equal(result.messages.at(-1)?.content, "letto");
    } finally {
      rmSync(cwd, { recursive: true, force: true });
    }
  });
});

describe("anteprime", () => {
  it("diff compatto", () => {
    const diff = lineDiff("a\nb\nc\n", "a\nB\nc\n");
    assert.ok(diff.includes("-b"));
    assert.ok(diff.includes("+B"));
    assert.ok(diff.includes(" a"));
  });

  it("edit mostra il diff prima di scrivere e gestisce $", async () => {
    const cwd = mkdtempSync(join(tmpdir(), "xevion-edit-"));
    try {
      writeFileSync(join(cwd, "f.txt"), "uno\ndue\n");
      const ctx = { cwd, emit: () => undefined };
      const args = { path: "f.txt", oldString: "due", newString: "$& tre", replaceAll: false };
      const preview = editTool.preview!(args, ctx);
      assert.ok(preview.includes("+$& tre"));
      await editTool.run(args, ctx);
      const { readFileSync } = await import("node:fs");
      assert.equal(readFileSync(join(cwd, "f.txt"), "utf8"), "uno\n$& tre\n");
    } finally {
      rmSync(cwd, { recursive: true, force: true });
    }
  });
});
