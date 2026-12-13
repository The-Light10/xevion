import type { Provider } from "./types.js";
import { openAICompatibleProvider } from "./openai-compatible.js";
import { ollamaProvider } from "./ollama.js";
import { getPreset } from "./presets.js";

export function getProvider(id: string): Provider {
  return getPreset(id).adapter === "ollama" ? ollamaProvider : openAICompatibleProvider;
}

/** Endpoint effettivo: quello configurato, altrimenti quello del preset. */
export function resolveBaseUrl(id: string, configured?: string): string {
  return configured ?? getPreset(id).baseUrl;
}
