import { openAICompatibleProvider } from "./openai-compatible.js";
import { ollamaProvider } from "./ollama.js";
import { getPreset } from "./presets.js";
export function getProvider(id) {
    return getPreset(id).adapter === "ollama" ? ollamaProvider : openAICompatibleProvider;
}
/** Endpoint effettivo: quello configurato, altrimenti quello del preset. */
export function resolveBaseUrl(id, configured) {
    return configured ?? getPreset(id).baseUrl;
}
//# sourceMappingURL=factory.js.map