import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { resolveApiKey, saveKey } from "../auth/store.js";
import { loadConfig, readGlobalConfig } from "../config/load.js";
import { globalConfigPath } from "../config/paths.js";
import { configSchema, type XevionConfig } from "../config/schema.js";
import { detectHardware } from "../local/hardware.js";
import { fetchModels, type CatalogModel } from "../providers/catalog.js";
import { PRESETS, type ProviderPreset } from "../providers/presets.js";
import { registerSecret } from "../security/redact.js";
import type { Prompter } from "./prompt.js";

export interface Connection {
  provider: string;
  model: string;
  baseUrl?: string;
  /** Chiave da usare solo in questa sessione, se non salvata. */
  sessionKey?: string;
}

function tag(preset: ProviderPreset): string {
  if (preset.local) return "[locale · gratis]";
  if (preset.free) return "[gratis con limiti]";
  return "[a pagamento]";
}

export function describeProviders(): string {
  return PRESETS.map((preset, index) => {
    const key = preset.apiKeyEnv ? resolveApiKey(preset.id).source : "n/a";
    const status = key === "env" ? " ✓ chiave da env" : key === "file" ? " ✓ chiave salvata" : "";
    return `  ${String(index + 1).padStart(2)}) ${preset.label.padEnd(30)} ${tag(preset).padEnd(20)}${status}\n      ${preset.note}`;
  }).join("\n");
}

async function pickPreset(prompter: Prompter, current?: string): Promise<ProviderPreset> {
  console.log("\nProvider disponibili:");
  console.log(describeProviders());
  const fallbackIndex = Math.max(0, PRESETS.findIndex((preset) => preset.id === current));
  for (;;) {
    const answer = await prompter.ask(`Scegli un provider [${fallbackIndex + 1}]: `);
    if (!answer) return PRESETS[fallbackIndex];
    const byNumber = PRESETS[Number(answer) - 1];
    const byId = PRESETS.find((preset) => preset.id === answer.toLowerCase());
    if (byNumber ?? byId) return (byNumber ?? byId)!;
    console.log("Scelta non valida.");
  }
}

async function obtainKey(prompter: Prompter, preset: ProviderPreset): Promise<{ key?: string; saved: boolean }> {
  const existing = resolveApiKey(preset.id);
  if (existing.key) return { key: existing.key, saved: existing.source === "file" };
  console.log(`\n${preset.label} richiede una chiave API${preset.free ? " (gratuita)" : ""}.`);
  if (preset.keyUrl) console.log(`Creala qui: ${preset.keyUrl}`);
  const key = await prompter.secret(`Incolla la chiave (non viene mostrata, Invio per saltare): `);
  if (!key) return { saved: false };
  registerSecret(key);
  const save = await prompter.confirm("Salvare la chiave per le prossime volte (file locale leggibile solo da te)?");
  if (save) saveKey(preset.id, key);
  return { key, saved: save };
}

function formatModel(model: CatalogModel, index: number): string {
  const flags = [model.free ? "gratis" : "a pagamento", model.tools === false ? "senza tool nativi" : model.tools ? "tool" : ""]
    .filter(Boolean)
    .join(", ");
  const ctx = model.context ? ` ctx ${Math.round(model.context / 1000)}k` : "";
  return `  ${String(index + 1).padStart(2)}) ${model.id}  (${flags}${ctx})`;
}

async function pickModel(prompter: Prompter, preset: ProviderPreset, baseUrl: string | undefined, key: string | undefined): Promise<string> {
  let models: CatalogModel[] = [];
  try {
    models = await fetchModels(preset, baseUrl, key);
  } catch (error) {
    console.log(`Elenco modelli non disponibile: ${(error as Error).message}`);
  }

  let suggested = preset.defaultModel;
  if (preset.adapter === "ollama") {
    const hardware = detectHardware(models.map((model) => model.id));
    console.log(`\nHardware: ${hardware.ramGb} GB RAM · ${hardware.cores} core. ${hardware.note}`);
    suggested = hardware.suggestedModel;
    if (models.length === 0) {
      console.log(`Nessun modello installato: Xevion scarichera' ${suggested} al primo avvio.`);
    }
  }

  // Per OpenRouter mostra solo i gratuiti: e' il motivo per cui lo si sceglie.
  const visible = preset.id === "openrouter" ? models.filter((model) => model.free) : models;
  const shown = visible.slice(0, 40);
  if (shown.length > 0) {
    if (!shown.some((model) => model.id === suggested)) {
      suggested = (shown.find((model) => model.free && model.tools !== false) ?? shown[0]).id;
    }
    console.log(`\nModelli ${preset.id === "openrouter" ? "gratuiti " : ""}disponibili su ${preset.label}:`);
    console.log(shown.map(formatModel).join("\n"));
    if (visible.length > shown.length) console.log(`  ... e altri ${visible.length - shown.length} (\`xevion models\` per l'elenco completo)`);
  }
  const answer = await prompter.ask(`Modello (numero o nome) [${suggested}]: `);
  if (!answer) return suggested;
  return shown[Number(answer) - 1]?.id ?? answer;
}

/** Wizard interattivo: provider, chiave e modello. */
export async function connect(prompter: Prompter, current?: XevionConfig): Promise<Connection> {
  const preset = await pickPreset(prompter, current?.provider);
  let baseUrl: string | undefined;
  if (preset.id === "custom") {
    baseUrl = (await prompter.ask(`Base URL [${preset.baseUrl}]: `)) || preset.baseUrl;
  } else if (current?.provider === preset.id) {
    baseUrl = current.baseUrl;
  }
  let sessionKey: string | undefined;
  let key: string | undefined;
  if (preset.apiKeyEnv || preset.id === "custom") {
    if (preset.id === "custom" && !resolveApiKey(preset.id).key) {
      const wants = await prompter.confirm("L'endpoint richiede una chiave?", false);
      if (wants) ({ key } = await obtainKey(prompter, preset));
    } else {
      ({ key } = await obtainKey(prompter, preset));
    }
    if (key && resolveApiKey(preset.id).source === "none") sessionKey = key;
    if (!key && preset.apiKeyEnv) {
      console.log(`Senza chiave le richieste falliranno: esporta ${preset.apiKeyEnv} o usa \`xevion auth login ${preset.id}\`.`);
    }
  }
  const model = await pickModel(prompter, preset, baseUrl, key);
  return { provider: preset.id, model, baseUrl, sessionKey };
}

/** Salva provider/modello/baseUrl nella configurazione globale, preservando il resto. */
export function persistConnection(connection: Connection, cwd: string): XevionConfig {
  const global = readGlobalConfig();
  const next: Record<string, unknown> = { ...global, provider: connection.provider, model: connection.model };
  if (connection.baseUrl) next.baseUrl = connection.baseUrl;
  else delete next.baseUrl;
  if (global.provider !== connection.provider) delete next.apiKeyEnv;
  const validated = configSchema.parse(next);
  const path = globalConfigPath();
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(validated, null, 2)}\n`, "utf8");
  return loadConfig(cwd);
}
