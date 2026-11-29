import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { chmodSync, closeSync, createReadStream, createWriteStream, existsSync, mkdirSync, openSync, readdirSync, renameSync, rmSync, statSync, } from "node:fs";
import { homedir } from "node:os";
import { basename, delimiter, dirname, join } from "node:path";
import { cacheHome } from "../config/paths.js";
export const OLLAMA_DEFAULT_HOST = "http://127.0.0.1:11434";
export const OLLAMA_VERSION = process.env.XEVION_OLLAMA_VERSION ?? "0.40.17";
export function runtimeDir() {
    return join(cacheHome(), "runtime", "ollama");
}
export function isLocalOllamaUrl(baseUrl) {
    if (!baseUrl)
        return true;
    try {
        const hostname = new URL(baseUrl).hostname;
        return hostname === "127.0.0.1" || hostname === "localhost" || hostname === "::1" || hostname === "[::1]";
    }
    catch {
        return false;
    }
}
function findOnPath(name) {
    for (const dir of (process.env.PATH ?? "").split(delimiter)) {
        if (!dir)
            continue;
        const candidate = join(dir, name);
        try {
            if (statSync(candidate).isFile())
                return candidate;
        }
        catch {
            // ignore
        }
    }
    return undefined;
}
export function findOllamaBinary() {
    const override = process.env.XEVION_OLLAMA_BIN;
    if (override && existsSync(override)) {
        return { binary: override, source: "override", managed: false };
    }
    const managed = findBinaryIn(runtimeDir());
    if (managed)
        return { binary: managed, source: "managed", managed: true };
    const onPath = findOnPath(process.platform === "win32" ? "ollama.exe" : "ollama");
    if (onPath)
        return { binary: onPath, source: "path", managed: false };
    if (process.platform === "darwin") {
        for (const app of [
            "/Applications/Ollama.app/Contents/Resources/ollama",
            join(homedir(), "Applications", "Ollama.app", "Contents", "Resources", "ollama"),
        ]) {
            if (existsSync(app))
                return { binary: app, source: "app", managed: false };
        }
    }
    return undefined;
}
export function platformAsset(platform = process.platform, arch = process.arch) {
    if (platform === "darwin")
        return "ollama-darwin.tgz";
    if (platform === "linux") {
        if (arch === "arm64")
            return "ollama-linux-arm64.tar.zst";
        if (arch === "x64")
            return "ollama-linux-amd64.tar.zst";
    }
    if (platform === "win32") {
        if (arch === "arm64")
            return "ollama-windows-arm64.zip";
        if (arch === "x64")
            return "ollama-windows-amd64.zip";
    }
    throw new Error(`Piattaforma non supportata per il runtime locale: ${platform}/${arch}`);
}
export async function isServerUp(baseUrl = OLLAMA_DEFAULT_HOST, timeoutMs = 1500) {
    try {
        const response = await fetch(`${baseUrl.replace(/\/$/, "")}/api/tags`, {
            signal: AbortSignal.timeout(timeoutMs),
        });
        return response.ok;
    }
    catch {
        return false;
    }
}
export async function ensureOllamaRuntime(options = {}) {
    const existing = findOllamaBinary();
    if (existing)
        return existing;
    if (options.allowDownload === false) {
        throw new Error("Ollama non trovato. Installalo da https://ollama.com/download oppure esegui `xevion setup`.");
    }
    const binary = await downloadOllamaRuntime(options);
    return { binary, source: "managed", managed: true };
}
export async function startOllamaServer(runtime, options = {}) {
    const baseUrl = options.baseUrl ?? OLLAMA_DEFAULT_HOST;
    if (await isServerUp(baseUrl))
        return;
    const logs = join(cacheHome(), "logs");
    mkdirSync(logs, { recursive: true });
    const logPath = join(logs, "ollama.log");
    const fd = openSync(logPath, "a");
    let child;
    try {
        child = spawn(runtime.binary, ["serve"], {
            cwd: dirname(runtime.binary),
            detached: true,
            stdio: ["ignore", fd, fd],
            env: {
                ...process.env,
                OLLAMA_HOST: hostOf(baseUrl),
            },
            windowsHide: true,
        });
    }
    finally {
        closeSync(fd);
    }
    if (!child)
        throw new Error("Impossibile avviare il runtime locale di Ollama.");
    child.unref();
    const deadline = Date.now() + 30_000;
    while (Date.now() < deadline) {
        if (await isServerUp(baseUrl, 1000))
            return;
        await delay(500);
    }
    throw new Error(`Ollama non si è avviato. Controlla il log: ${logPath}`);
}
export async function listOllamaModels(baseUrl = OLLAMA_DEFAULT_HOST) {
    const response = await fetch(`${baseUrl.replace(/\/$/, "")}/api/tags`, {
        signal: AbortSignal.timeout(5000),
    });
    if (!response.ok)
        throw new Error(`Ollama HTTP ${response.status}`);
    const data = (await response.json());
    return (data.models ?? []).map((item) => item.name ?? item.model ?? "").filter(Boolean);
}
export async function hasOllamaModel(baseUrl, model) {
    const models = await listOllamaModels(baseUrl);
    const wanted = model.includes(":") ? model : `${model}:latest`;
    return models.some((name) => name === model || name === wanted);
}
export async function pullOllamaModel(baseUrl, model, onProgress) {
    const response = await fetch(`${baseUrl.replace(/\/$/, "")}/api/pull`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ model, stream: true }),
    });
    if (!response.ok || !response.body) {
        const detail = await response.text().catch(() => "");
        throw new Error(`Ollama HTTP ${response.status}: ${detail.slice(0, 300)}`);
    }
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let last = 0;
    for (;;) {
        const { done, value } = await reader.read();
        if (done)
            break;
        buffer += decoder.decode(value, { stream: true });
        let split;
        while ((split = buffer.indexOf("\n")) >= 0) {
            const line = buffer.slice(0, split).trim();
            buffer = buffer.slice(split + 1);
            if (!line)
                continue;
            let chunk;
            try {
                chunk = JSON.parse(line);
            }
            catch {
                continue;
            }
            if (chunk.error)
                throw new Error(`Ollama: ${chunk.error}`);
            const now = Date.now();
            if (onProgress && now - last > 500) {
                last = now;
                if (chunk.total && chunk.completed !== undefined) {
                    const pct = Math.round((chunk.completed / chunk.total) * 100);
                    onProgress(`Scarico ${model}: ${pct}% (${mb(chunk.completed)}/${mb(chunk.total)} MB)`);
                }
                else if (chunk.status) {
                    onProgress(`${chunk.status}...`);
                }
            }
        }
    }
    onProgress?.(`Modello ${model} pronto.`);
}
async function downloadOllamaRuntime(options) {
    const asset = platformAsset();
    const dir = runtimeDir();
    const archiveOverride = options.archivePath ?? process.env.XEVION_OLLAMA_ARCHIVE;
    const archive = archiveOverride ?? join(cacheHome(), "downloads", asset);
    if (!archiveOverride) {
        const url = `https://github.com/ollama/ollama/releases/download/v${OLLAMA_VERSION}/${asset}`;
        options.onProgress?.(`Scarico Ollama ${OLLAMA_VERSION}...`);
        await downloadFile(url, archive, options.onProgress);
        const expected = await fetchChecksum(asset);
        if (expected) {
            const actual = await sha256File(archive);
            if (actual !== expected) {
                rmSync(archive, { force: true });
                throw new Error(`Checksum non valido per ${asset}`);
            }
        }
    }
    else if (!existsSync(archive)) {
        throw new Error(`Archivio Ollama non trovato: ${archive}`);
    }
    const temp = `${dir}.tmp`;
    rmSync(temp, { recursive: true, force: true });
    mkdirSync(temp, { recursive: true });
    options.onProgress?.("Estraggo il runtime locale...");
    extractArchive(archive, temp);
    const found = findBinaryIn(temp);
    if (!found) {
        rmSync(temp, { recursive: true, force: true });
        throw new Error(`Binario ollama non trovato nell'archivio ${asset}`);
    }
    const relative = found.slice(temp.length + 1);
    if (process.platform !== "win32")
        chmodSync(found, 0o755);
    rmSync(dir, { recursive: true, force: true });
    renameSync(temp, dir);
    const binary = join(dir, relative);
    if (process.platform !== "win32")
        chmodSync(binary, 0o755);
    options.onProgress?.(`Runtime locale installato in ${dir}`);
    return binary;
}
export async function downloadFile(url, dest, onProgress) {
    const response = await fetch(url, { redirect: "follow" });
    if (!response.ok || !response.body) {
        throw new Error(`Download fallito: HTTP ${response.status}`);
    }
    const total = Number(response.headers.get("content-length") ?? 0);
    let received = 0;
    let last = 0;
    mkdirSync(dirname(dest), { recursive: true });
    const part = `${dest}.part`;
    const file = createWriteStream(part);
    const reader = response.body.getReader();
    let failure;
    try {
        for (;;) {
            const { done, value } = await reader.read();
            if (done)
                break;
            if (!value)
                continue;
            received += value.byteLength;
            if (!file.write(Buffer.from(value))) {
                await new Promise((resolve, reject) => {
                    file.once("drain", resolve);
                    file.once("error", reject);
                });
            }
            const now = Date.now();
            if (onProgress && total > 0 && now - last > 500) {
                last = now;
                const pct = Math.round((received / total) * 100);
                onProgress(`Scarico ${basename(dest)}: ${pct}% (${mb(received)}/${mb(total)} MB)`);
            }
        }
    }
    catch (error) {
        failure = total > 0 && received < total
            ? new Error(`Download incompleto: ${mb(received)}/${mb(total)} MB`)
            : error;
    }
    await new Promise((resolve, reject) => {
        file.end(() => resolve());
        file.once("error", reject);
    }).catch((error) => {
        failure ??= error;
    });
    if (failure) {
        rmSync(part, { force: true });
        throw failure;
    }
    if (total > 0 && received !== total) {
        rmSync(part, { force: true });
        throw new Error(`Download incompleto: ${mb(received)}/${mb(total)} MB`);
    }
    renameSync(part, dest);
}
async function fetchChecksum(asset) {
    try {
        const response = await fetch(`https://github.com/ollama/ollama/releases/download/v${OLLAMA_VERSION}/sha256sum.txt`);
        if (!response.ok)
            return undefined;
        const text = await response.text();
        for (const line of text.split(/\r?\n/)) {
            const match = line.trim().match(/^([a-f0-9]{64})\s+\*?(.+)$/i);
            if (match && match[2] === asset)
                return match[1].toLowerCase();
        }
    }
    catch {
        // checksum opzionale: il download HTTPS resta verificato dal TLS
    }
    return undefined;
}
async function sha256File(path) {
    const hash = createHash("sha256");
    for await (const chunk of createReadStream(path)) {
        hash.update(chunk);
    }
    return hash.digest("hex");
}
function extractArchive(archive, dest) {
    const lower = archive.toLowerCase();
    let args;
    if (lower.endsWith(".tar.zst")) {
        args = ["--zstd", "-xf", archive, "-C", dest];
    }
    else if (lower.endsWith(".zip")) {
        args = ["-xf", archive, "-C", dest];
    }
    else {
        args = ["-xzf", archive, "-C", dest];
    }
    let result = spawnSync("tar", args, { stdio: "ignore" });
    if (result.status !== 0 && lower.endsWith(".zip") && process.platform === "win32") {
        const quote = (value) => `'${value.replace(/'/g, "''")}'`;
        result = spawnSync("powershell", [
            "-NoProfile",
            "-Command",
            `Expand-Archive -LiteralPath ${quote(archive)} -DestinationPath ${quote(dest)} -Force`,
        ], { stdio: "ignore" });
    }
    if (result.status !== 0) {
        throw new Error("Estrazione del runtime fallita. Installa Ollama manualmente da https://ollama.com/download");
    }
}
function findBinaryIn(root) {
    const names = process.platform === "win32" ? ["ollama.exe"] : ["ollama"];
    for (const name of names) {
        for (const candidate of [join(root, name), join(root, "bin", name)]) {
            if (existsSync(candidate))
                return candidate;
        }
    }
    const stack = [{ dir: root, depth: 0 }];
    while (stack.length > 0) {
        const current = stack.pop();
        if (current.depth > 3)
            continue;
        let entries;
        try {
            entries = readdirSync(current.dir);
        }
        catch {
            continue;
        }
        for (const entry of entries) {
            const full = join(current.dir, entry);
            try {
                if (statSync(full).isDirectory()) {
                    stack.push({ dir: full, depth: current.depth + 1 });
                }
                else if (names.includes(entry)) {
                    return full;
                }
            }
            catch {
                // ignore
            }
        }
    }
    return undefined;
}
function hostOf(baseUrl) {
    try {
        return new URL(baseUrl).host;
    }
    catch {
        return "127.0.0.1:11434";
    }
}
function mb(bytes) {
    return (bytes / (1024 * 1024)).toFixed(1);
}
function delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}
//# sourceMappingURL=ollama.js.map