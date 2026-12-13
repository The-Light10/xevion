import type { UiEvent, Usage } from "../core/events.js";

const RESET = "\x1b[0m";
const DIM = "\x1b[2m";
const BOLD = "\x1b[1m";
const GREEN = "\x1b[32m";
const RED = "\x1b[31m";
const CYAN = "\x1b[36m";
const YELLOW = "\x1b[33m";
const MAGENTA = "\x1b[35m";

export type CostKind = "locale" | "gratis" | "cloud";

export class Renderer {
  private readonly color: boolean;

  constructor(private readonly asciiOnly = false) {
    this.color = !asciiOnly && Boolean(process.stdout.isTTY) && !process.env.NO_COLOR;
  }

  private paint(color: string, text: string): string {
    return this.color ? `${color}${text}${RESET}` : text;
  }

  private mark(symbol: string, fallback: string): string {
    return this.asciiOnly ? fallback : symbol;
  }

  dim(text: string): string {
    return this.paint(DIM, text);
  }

  warn(text: string): string {
    return this.paint(YELLOW, `${this.mark("!", "!")} ${text}`);
  }

  title(text: string): string {
    return this.paint(BOLD, text);
  }

  prompt(): string {
    return `${this.paint(BOLD + MAGENTA, this.mark("❯", ">"))} `;
  }

  header(model: string, provider: string, kind: CostKind, cost: number): string {
    const sep = this.mark("·", "-");
    const tag =
      kind === "locale" ? `[locale ${sep} gratis]` : kind === "gratis" ? `[cloud ${sep} piano gratuito]` : `[cloud ${sep} $${cost.toFixed(4)}]`;
    return `${this.paint(BOLD + CYAN, "xevion")} ${this.paint(DIM, `${provider}/${model}`)} ${this.paint(YELLOW, tag)}`;
  }

  usage(usage: Usage, local: boolean): string {
    const sep = this.mark("·", "-");
    const cost = local || usage.costUsd === 0 ? "gratis" : `$${usage.costUsd.toFixed(4)}`;
    return this.dim(`token ${usage.inputTokens} in / ${usage.outputTokens} out ${sep} ${cost}`);
  }

  event(event: UiEvent): string | undefined {
    switch (event.type) {
      case "text":
        return event.text;
      case "tool": {
        if (event.status === "start") {
          const detail = (event.detail ?? "").replace(/\s+/g, " ");
          const short = detail.length > 120 ? `${detail.slice(0, 117)}...` : detail;
          return this.paint(DIM, `${this.mark("›", ">")} ${event.name} ${short}`);
        }
        return event.ok
          ? this.paint(GREEN, `${this.mark("✔", "[OK]")} ${event.name}`)
          : `${this.paint(RED, `${this.mark("✖", "[X]")} ${event.name}`)} ${event.detail ?? ""}`;
      }
      case "info":
        return this.paint(DIM, `${this.mark("·", "-")} ${event.text}`);
      case "error":
        return this.paint(RED, `${this.mark("✖", "!")} ${event.text}`);
      case "usage":
      case "done":
        return undefined;
    }
  }

  diff(text: string): string {
    return text
      .split("\n")
      .map((line) => {
        if (line.startsWith("---") || line.startsWith("+++")) return this.paint(DIM, line);
        if (line.startsWith("-")) return this.paint(RED, line);
        if (line.startsWith("+")) return this.paint(GREEN, line);
        return line;
      })
      .join("\n");
  }
}
