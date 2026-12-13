import { chmodSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { configHome } from "../config/paths.js";
import { findPreset } from "../providers/presets.js";
// Le chiavi salvate con `xevion auth login` vivono in un file separato dalla
// configurazione, leggibile solo dal tuo utente (0600). Una variabile
// d'ambiente impostata ha sempre la precedenza sul file.
export const authPath = () => process.env.XEVION_AUTH_FILE ?? join(configHome(), "auth.json");
function readAuth() {
    const path = authPath();
    if (!existsSync(path))
        return {};
    try {
        const parsed = JSON.parse(readFileSync(path, "utf8"));
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed))
            return parsed;
    }
    catch {
        // file danneggiato: trattato come vuoto
    }
    return {};
}
function writeAuth(data) {
    const path = authPath();
    mkdirSync(dirname(path), { recursive: true });
    const keys = Object.keys(data);
    if (keys.length === 0) {
        rmSync(path, { force: true });
        return;
    }
    writeFileSync(path, `${JSON.stringify(data, null, 2)}\n`, { encoding: "utf8", mode: 0o600 });
    if (process.platform !== "win32")
        chmodSync(path, 0o600);
}
export function saveKey(provider, key) {
    const trimmed = key.trim();
    if (!trimmed)
        throw new Error("Chiave vuota");
    const data = readAuth();
    data[provider] = { key: trimmed, savedAt: new Date().toISOString() };
    writeAuth(data);
}
export function removeKey(provider) {
    const data = readAuth();
    if (!(provider in data))
        return false;
    delete data[provider];
    writeAuth(data);
    return true;
}
export function storedProviders() {
    return Object.keys(readAuth()).sort();
}
export function storedKeys() {
    return Object.values(readAuth())
        .map((entry) => entry.key)
        .filter((key) => typeof key === "string" && key.length >= 8);
}
/** Trova la chiave per un provider: prima la variabile d'ambiente, poi il file salvato. */
export function resolveApiKey(provider, apiKeyEnv) {
    const preset = findPreset(provider);
    const envName = apiKeyEnv ?? preset?.apiKeyEnv;
    if (envName) {
        const value = process.env[envName];
        if (value && value.trim())
            return { key: value.trim(), source: "env", envName };
    }
    const stored = readAuth()[preset?.id ?? provider];
    if (stored?.key)
        return { key: stored.key, source: "file", envName };
    return { source: "none", envName };
}
//# sourceMappingURL=store.js.map