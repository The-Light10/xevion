import { createInterface } from "node:readline/promises";
import type { XevionConfig } from "../config/schema.js";
import { getPreset } from "../providers/presets.js";
import {
  OLLAMA_DEFAULT_HOST,
  ensureOllamaRuntime,
  findOllamaBinary,
  hasOllamaModel,
  isLocalOllamaUrl,
  isServerUp,
  pullOllamaModel,
  startOllamaServer,
} from "../runtime/ollama.js";

export interface SetupOptions {
  autoYes?: boolean;
  onProgress?: (line: string) => void;
  /** Domanda di conferma fornita dalla sessione (evita un secondo readline). */
  confirm?: (question: string) => Promise<boolean>;
}

async function confirm(question: string, options: SetupOptions): Promise<boolean> {
  if (options.autoYes) return true;
  if (options.confirm) return options.confirm(question);
  if (!process.stdin.isTTY) return false;
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const answer = (await rl.question(`${question} [Y/n]: `)).trim().toLowerCase();
    return answer === "" || answer === "y" || answer === "yes" || answer === "s" || answer === "si" || answer === "sì";
  } finally {
    rl.close();
  }
}

function modelSizeHint(model: string): string {
  if (model.includes(":0.5b")) return "~0.4 GB";
  if (model.includes(":1.5b")) return "~1.0 GB";
  if (model.includes(":3b")) return "~1.9 GB";
  if (model.includes(":7b")) return "~4.7 GB";
  return "alcune centinaia di MB";
}

export async function ensureLocalRuntime(config: XevionConfig, options: SetupOptions = {}): Promise<void> {
  if (getPreset(config.provider).adapter !== "ollama") return;
  const baseUrl = config.baseUrl ?? OLLAMA_DEFAULT_HOST;
  if (!isLocalOllamaUrl(baseUrl)) return;

  const say = options.onProgress ?? ((line: string) => console.log(line));

  let runtime = findOllamaBinary();
  if (!runtime) {
    const accepted = await confirm(
      "Ollama non è installato. Scaricare il runtime locale (~180 MB) ora?",
      options,
    );
    if (!accepted) {
      throw new Error(
        "Runtime locale non installato. Esegui `xevion setup` in un terminale interattivo oppure installa Ollama da https://ollama.com/download",
      );
    }
    say("Scarico il runtime locale di Ollama...");
    runtime = await ensureOllamaRuntime({ onProgress: say });
  }

  if (!(await isServerUp(baseUrl))) {
    say("Avvio il runtime locale di Ollama...");
    await startOllamaServer(runtime, { baseUrl });
  }

  if (!(await hasOllamaModel(baseUrl, config.model))) {
    const accepted = await confirm(
      `Il modello ${config.model} non è installato (${modelSizeHint(config.model)}). Scaricarlo ora?`,
      options,
    );
    if (!accepted) {
      throw new Error(`Modello ${config.model} non installato. Esegui \`xevion setup\` in un terminale interattivo per scaricarlo.`);
    }
    say(`Scarico il modello ${config.model}...`);
    await pullOllamaModel(baseUrl, config.model, say);
  }
}
