import { findModel } from "./registry.js";
async function getJson(url, apiKey, timeoutMs = 15000) {
    const headers = { accept: "application/json" };
    if (apiKey)
        headers.authorization = `Bearer ${apiKey}`;
    const response = await fetch(url, { headers, signal: AbortSignal.timeout(timeoutMs) });
    if (!response.ok) {
        const detail = await response.text().catch(() => "");
        if (response.status === 401 || response.status === 403) {
            throw new Error(`Chiave mancante o non valida (HTTP ${response.status}). Usa \`xevion auth login\`.`);
        }
        throw new Error(`HTTP ${response.status} da ${new URL(url).host}: ${detail.slice(0, 200)}`);
    }
    return response.json();
}
function isZero(value) {
    return value !== undefined && Number(value) === 0;
}
export function parseOpenRouterModels(data) {
    const list = data?.data ?? [];
    return list
        .filter((item) => typeof item.id === "string")
        .map((item) => ({
        id: item.id,
        free: isZero(item.pricing?.prompt) && isZero(item.pricing?.completion),
        tools: item.supported_parameters ? item.supported_parameters.includes("tools") : undefined,
        context: item.context_length,
    }));
}
export function parseOpenAIModels(data, free) {
    const list = data?.data ?? [];
    return list
        .filter((item) => typeof item.id === "string")
        .map((item) => {
        const id = item.id.replace(/^models\//, "");
        return { id, free, tools: findModel(id)?.toolCalling, context: item.context_window };
    });
}
export function parseOllamaModels(data) {
    const list = data?.models ?? [];
    return list
        .map((item) => item.name ?? item.model ?? "")
        .filter(Boolean)
        .map((id) => ({ id, free: true, tools: findModel(id)?.toolCalling }));
}
/** Elenca i modelli realmente disponibili presso il provider. */
export async function fetchModels(preset, baseUrl, apiKey) {
    const base = (baseUrl ?? preset.baseUrl).replace(/\/$/, "");
    let models;
    if (preset.adapter === "ollama") {
        models = parseOllamaModels(await getJson(`${base}/api/tags`, undefined, 5000));
    }
    else if (preset.id === "openrouter") {
        models = parseOpenRouterModels(await getJson(`${base}/models`, apiKey));
    }
    else {
        models = parseOpenAIModels(await getJson(`${base}/models`, apiKey), preset.free);
    }
    return models.sort((a, b) => Number(b.free) - Number(a.free) || a.id.localeCompare(b.id));
}
//# sourceMappingURL=catalog.js.map