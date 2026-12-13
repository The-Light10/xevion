const RESET = "\x1b[0m";
const DIM = "\x1b[2m";
const BOLD = "\x1b[1m";
const GREEN = "\x1b[32m";
const RED = "\x1b[31m";
const CYAN = "\x1b[36m";
const YELLOW = "\x1b[33m";
const MAGENTA = "\x1b[35m";
export class Renderer {
    asciiOnly;
    color;
    constructor(asciiOnly = false) {
        this.asciiOnly = asciiOnly;
        this.color = !asciiOnly && Boolean(process.stdout.isTTY) && !process.env.NO_COLOR;
    }
    paint(color, text) {
        return this.color ? `${color}${text}${RESET}` : text;
    }
    mark(symbol, fallback) {
        return this.asciiOnly ? fallback : symbol;
    }
    dim(text) {
        return this.paint(DIM, text);
    }
    warn(text) {
        return this.paint(YELLOW, `${this.mark("!", "!")} ${text}`);
    }
    title(text) {
        return this.paint(BOLD, text);
    }
    prompt() {
        return `${this.paint(BOLD + MAGENTA, this.mark("❯", ">"))} `;
    }
    header(model, provider, kind, cost) {
        const sep = this.mark("·", "-");
        const tag = kind === "locale" ? `[locale ${sep} gratis]` : kind === "gratis" ? `[cloud ${sep} piano gratuito]` : `[cloud ${sep} $${cost.toFixed(4)}]`;
        return `${this.paint(BOLD + CYAN, "xevion")} ${this.paint(DIM, `${provider}/${model}`)} ${this.paint(YELLOW, tag)}`;
    }
    usage(usage, local) {
        const sep = this.mark("·", "-");
        const cost = local || usage.costUsd === 0 ? "gratis" : `$${usage.costUsd.toFixed(4)}`;
        return this.dim(`token ${usage.inputTokens} in / ${usage.outputTokens} out ${sep} ${cost}`);
    }
    event(event) {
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
    diff(text) {
        return text
            .split("\n")
            .map((line) => {
            if (line.startsWith("---") || line.startsWith("+++"))
                return this.paint(DIM, line);
            if (line.startsWith("-"))
                return this.paint(RED, line);
            if (line.startsWith("+"))
                return this.paint(GREEN, line);
            return line;
        })
            .join("\n");
    }
}
//# sourceMappingURL=render.js.map