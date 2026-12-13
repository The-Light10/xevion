import type { ProviderPreset } from "./presets.js";
import { findModel } from "./registry.js";

export interface CatalogModel {
  id: string;
  /** Utilizzabile senza pagare (modello locale, :free o free tier del provider). */
  free: boolean;
  /** Supporto al tool calling nativo, se il provider lo dichiara. */
  tools?: boolean;
  context?: number;
}

interface OpenRouterModel {
  id: string;
  context_length?: number;
  pricing?: { prompt?: string; completion?: string };
  supported_parameters?: string[];
}

async function getJson(url: string, apiKey?: string, timeoutMs = 15000): Promise<unknown> {
  const headers: Record<string, string> = { accept: "application/json" };
  if (apiKey) headers.authorization = `Bearer ${apiKey}`;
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

function isZero(value: string | undefined): boolean {
  return value !== undefined && Number(value) === 0;
}

export function parseOpenRouterModels(data: unknown): CatalogModel[] {
  const list = (data as { data?: OpenRouterModel[] })?.data ?? [];
  return list
    .filter((item) => typeof item.id === "string")
    .map((item) => ({
      id: item.id,
      free: isZero(item.pricing?.prompt) && isZero(item.pricing?.completion),
      tools: item.supported_parameters ? item.supported_parameters.includes("tools") : undefined,
      context: item.context_length,
    }));
}

export function parseOpenAIModels(data: unknown, free: boolean): CatalogModel[] {
  const list = (data as { data?: Array<{ id?: string; context_window?: number }> })?.data ?? [];
  return list
    .filter((item) => typeof item.id === "string")
    .map((item) => {
      const id = item.id!.replace(/^models\//, "");
      return { id, free, tools: findModel(id)?.toolCalling, context: item.context_window };
    });
}

export function parseOllamaModels(data: unknown): CatalogModel[] {
  const list = (data as { models?: Array<{ name?: string; model?: string }> })?.models ?? [];
  return list
    .map((item) => item.name ?? item.model ?? "")
    .filter(Boolean)
    .map((id) => ({ id, free: true, tools: findModel(id)?.toolCalling }));
}

/** Elenca i modelli realmente disponibili presso il provider. */
export async function fetchModels(preset: ProviderPreset, baseUrl: string | undefined, apiKey?: string): Promise<CatalogModel[]> {
  const base = (baseUrl ?? preset.baseUrl).replace(/\/$/, "");
  let models: CatalogModel[];
  if (preset.adapter === "ollama") {
    models = parseOllamaModels(await getJson(`${base}/api/tags`, undefined, 5000));
  } else if (preset.id === "openrouter") {
    models = parseOpenRouterModels(await getJson(`${base}/models`, apiKey));
  } else {
    models = parseOpenAIModels(await getJson(`${base}/models`, apiKey), preset.free);
  }
  return models.sort((a, b) => Number(b.free) - Number(a.free) || a.id.localeCompare(b.id));
}
