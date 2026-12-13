// Provider pronti all'uso. Tutti tranne Ollama parlano l'API chat compatibile
// con OpenAI, quindi condividono lo stesso adapter: cambia solo l'endpoint,
// la variabile d'ambiente della chiave e il modello di default.

export type Adapter = "ollama" | "openai";

export interface ProviderPreset {
  id: string;
  label: string;
  adapter: Adapter;
  baseUrl: string;
  /** Variabile d'ambiente letta per la chiave. Assente = nessuna chiave richiesta. */
  apiKeyEnv?: string;
  /** Modello proposto quando si sceglie il provider. */
  defaultModel: string;
  /** Il provider gira sulla tua macchina. */
  local: boolean;
  /** Esiste un uso gratuito (locale, free tier o modelli gratuiti). */
  free: boolean;
  /** Come ottenere la chiave, mostrato nel wizard e in /connect. */
  keyUrl?: string;
  /** Nota breve sulle condizioni d'uso gratuito. */
  note: string;
}

export const PRESETS: ProviderPreset[] = [
  {
    id: "ollama",
    label: "Ollama (locale)",
    adapter: "ollama",
    baseUrl: "http://127.0.0.1:11434",
    defaultModel: "qwen2.5-coder:7b",
    local: true,
    free: true,
    note: "Gratis e offline: il modello gira sul tuo computer.",
  },
  {
    id: "openrouter",
    label: "OpenRouter",
    adapter: "openai",
    baseUrl: "https://openrouter.ai/api/v1",
    apiKeyEnv: "OPENROUTER_API_KEY",
    defaultModel: "openrouter/free",
    local: false,
    free: true,
    keyUrl: "https://openrouter.ai/keys",
    note: "Modelli gratuiti (suffisso :free) e il router openrouter/free, con limiti giornalieri.",
  },
  {
    id: "groq",
    label: "Groq",
    adapter: "openai",
    baseUrl: "https://api.groq.com/openai/v1",
    apiKeyEnv: "GROQ_API_KEY",
    defaultModel: "llama-3.3-70b-versatile",
    local: false,
    free: true,
    keyUrl: "https://console.groq.com/keys",
    note: "Free tier molto veloce, con limiti al minuto.",
  },
  {
    id: "gemini",
    label: "Google Gemini",
    adapter: "openai",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    apiKeyEnv: "GEMINI_API_KEY",
    defaultModel: "gemini-2.5-flash",
    local: false,
    free: true,
    keyUrl: "https://aistudio.google.com/apikey",
    note: "Free tier di Google AI Studio, con limiti al minuto e al giorno.",
  },
  {
    id: "cerebras",
    label: "Cerebras",
    adapter: "openai",
    baseUrl: "https://api.cerebras.ai/v1",
    apiKeyEnv: "CEREBRAS_API_KEY",
    defaultModel: "gpt-oss-120b",
    local: false,
    free: true,
    keyUrl: "https://cloud.cerebras.ai",
    note: "Free tier con limiti giornalieri di token.",
  },
  {
    id: "mistral",
    label: "Mistral",
    adapter: "openai",
    baseUrl: "https://api.mistral.ai/v1",
    apiKeyEnv: "MISTRAL_API_KEY",
    defaultModel: "devstral-small-latest",
    local: false,
    free: true,
    keyUrl: "https://console.mistral.ai/api-keys",
    note: "Piano Experiment gratuito, con limiti di frequenza.",
  },
  {
    id: "lmstudio",
    label: "LM Studio (locale)",
    adapter: "openai",
    baseUrl: "http://127.0.0.1:1234/v1",
    defaultModel: "local-model",
    local: true,
    free: true,
    note: "Gratis e offline tramite il server locale di LM Studio.",
  },
  {
    id: "openai",
    label: "OpenAI",
    adapter: "openai",
    baseUrl: "https://api.openai.com/v1",
    apiKeyEnv: "OPENAI_API_KEY",
    defaultModel: "gpt-4.1-mini",
    local: false,
    free: false,
    keyUrl: "https://platform.openai.com/api-keys",
    note: "A pagamento.",
  },
  {
    id: "anthropic",
    label: "Anthropic",
    adapter: "openai",
    baseUrl: "https://api.anthropic.com/v1",
    apiKeyEnv: "ANTHROPIC_API_KEY",
    defaultModel: "claude-haiku-4-5",
    local: false,
    free: false,
    keyUrl: "https://console.anthropic.com/settings/keys",
    note: "A pagamento, tramite l'endpoint compatibile OpenAI.",
  },
  {
    id: "custom",
    label: "Endpoint compatibile OpenAI",
    adapter: "openai",
    baseUrl: "http://127.0.0.1:8000/v1",
    defaultModel: "default",
    local: false,
    free: false,
    note: "Qualsiasi server chat/completions (vLLM, llama.cpp, LiteLLM...).",
  },
];

/** Vecchi id accettati nei file di configurazione esistenti. */
const ALIASES: Record<string, string> = {
  "openai-compatible": "custom",
  google: "gemini",
};

export const PROVIDER_IDS = PRESETS.map((preset) => preset.id);

export function normalizeProviderId(id: string): string {
  return ALIASES[id] ?? id;
}

export function findPreset(id: string): ProviderPreset | undefined {
  const wanted = normalizeProviderId(id);
  return PRESETS.find((preset) => preset.id === wanted);
}

export function getPreset(id: string): ProviderPreset {
  const preset = findPreset(id);
  if (!preset) throw new Error(`Provider sconosciuto: ${id}. Disponibili: ${PROVIDER_IDS.join(", ")}`);
  return preset;
}
