import { arch, cpus, platform, totalmem } from "node:os";

export interface HardwareInfo {
  platform: string;
  arch: string;
  ramGb: number;
  cores: number;
  appleSilicon: boolean;
  suggestedModel: string;
  note: string;
}

// Modelli locali in ordine di preferenza per un agente di coding con tool.
const PREFERRED = ["qwen2.5-coder:7b", "qwen3:8b", "qwen2.5:7b", "llama3.1:8b", "qwen3:4b", "qwen2.5-coder:3b", "qwen2.5:3b", "llama3.2:3b", "qwen2.5-coder:1.5b"];

export function detectHardware(installed: string[] = []): HardwareInfo {
  const ramGb = totalmem() / 1024 ** 3;
  const isApple = platform() === "darwin" && arch() === "arm64";
  let suggestedModel = "qwen2.5-coder:7b";
  let note = "Buono per modelli coder 7B con tool calling.";
  if (ramGb < 6) {
    suggestedModel = "qwen2.5-coder:3b";
    note = "RAM limitata: modello 3B piu' leggero.";
  } else if (isApple && ramGb >= 16) {
    note = "Apple Silicon: buona velocita' con modelli 7B quantizzati.";
  } else if (ramGb >= 32) {
    note = "RAM abbondante: puoi provare modelli piu' grandi.";
  }
  const usable = PREFERRED.find((model) => installed.includes(model));
  if (usable) {
    suggestedModel = usable;
    note = `${note} Gia' installato: ${usable}.`;
  }
  return {
    platform: platform(),
    arch: arch(),
    ramGb: Math.round(ramGb * 10) / 10,
    cores: cpus().length,
    appleSilicon: isApple,
    suggestedModel,
    note,
  };
}
