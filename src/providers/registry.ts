import type { ModelInfo } from "./types.js";

// Modelli con caratteristiche note. Per tutti gli altri Xevion assume il
// tool calling nativo e, se il provider lo rifiuta, passa al fallback testuale.
const models: ModelInfo[] = [
  { id: "qwen2.5-coder:7b", provider: "ollama", label: "Qwen2.5 Coder 7B", context: 32768, toolCalling: true, local: true },
  { id: "qwen2.5-coder:3b", provider: "ollama", label: "Qwen2.5 Coder 3B", context: 32768, toolCalling: true, local: true },
  { id: "qwen2.5-coder:1.5b", provider: "ollama", label: "Qwen2.5 Coder 1.5B", context: 32768, toolCalling: true, local: true },
  { id: "qwen2.5:3b", provider: "ollama", label: "Qwen2.5 3B", context: 32768, toolCalling: true, local: true },
  { id: "qwen2.5:7b", provider: "ollama", label: "Qwen2.5 7B", context: 32768, toolCalling: true, local: true },
  { id: "qwen3:4b", provider: "ollama", label: "Qwen3 4B", context: 40960, toolCalling: true, local: true },
  { id: "qwen3:8b", provider: "ollama", label: "Qwen3 8B", context: 40960, toolCalling: true, local: true },
  { id: "llama3.2:3b", provider: "ollama", label: "Llama 3.2 3B", context: 8192, toolCalling: true, local: true },
  { id: "llama3.1:8b", provider: "ollama", label: "Llama 3.1 8B", context: 131072, toolCalling: true, local: true },
  { id: "phi3.5:3.8b", provider: "ollama", label: "Phi 3.5 mini", context: 128000, toolCalling: false, local: true },
  { id: "gemma2:2b", provider: "ollama", label: "Gemma 2 2B", context: 8192, toolCalling: false, local: true },
  { id: "deepseek-coder:6.7b", provider: "ollama", label: "DeepSeek Coder 6.7B", context: 16384, toolCalling: false, local: true },
  { id: "openrouter/free", provider: "openrouter", label: "OpenRouter Free router", context: 200000, toolCalling: true, local: false },
  { id: "gpt-4o-mini", provider: "openai", label: "GPT-4o mini", context: 128000, toolCalling: true, local: false, priceIn: 0.15, priceOut: 0.6 },
  { id: "gpt-4.1-mini", provider: "openai", label: "GPT-4.1 mini", context: 1047576, toolCalling: true, local: false, priceIn: 0.4, priceOut: 1.6 },
  { id: "claude-haiku-4-5", provider: "anthropic", label: "Claude Haiku 4.5", context: 200000, toolCalling: true, local: false, priceIn: 1, priceOut: 5 },
];

export function listModels(): ModelInfo[] {
  return [...models];
}

export function findModel(id: string): ModelInfo | undefined {
  return models.find((model) => model.id === id);
}

export function estimateCost(modelId: string, inputTokens: number, outputTokens: number): number {
  const model = findModel(modelId);
  if (!model || model.priceIn === undefined || model.priceOut === undefined) return 0;
  return (inputTokens / 1_000_000) * model.priceIn + (outputTokens / 1_000_000) * model.priceOut;
}

export function supportsToolCalling(modelId: string): boolean {
  return findModel(modelId)?.toolCalling ?? true;
}
