import type { Message, ToolCall, ToolParam } from "../providers/types.js";

const HEADER = `Il modello corrente non supporta il tool calling nativo: usa questo protocollo testuale.
Per usare un tool, rispondi SOLO con uno o piu' blocchi cosi' fatti (nessun altro testo):

\`\`\`xevion-tool
{"tool":"read","arguments":{"path":"src/index.ts"}}
\`\`\`

Dopo ogni blocco riceverai il risultato in un messaggio che inizia con "Risultato del tool".
Quando hai finito, rispondi con testo normale, senza blocchi.
Usa sempre JSON valido; "arguments" deve essere un oggetto.`;

/** Istruzioni del protocollo di fallback, con l'elenco dei tool e dei loro parametri. */
export function fallbackInstructions(tools: ToolParam[] = []): string {
  if (tools.length === 0) return HEADER;
  const list = tools
    .map((tool) => `- ${tool.name}: ${tool.description}\n  parametri: ${JSON.stringify(tool.parameters)}`)
    .join("\n");
  return `${HEADER}\n\nTool disponibili:\n${list}`;
}

/** @deprecated usare fallbackInstructions(tools) */
export const FALLBACK_INSTRUCTIONS = HEADER;

/**
 * Converte la cronologia in sola chat testuale: i modelli senza tool calling
 * rifiutano messaggi con ruolo "tool" o con tool_calls.
 */
export function toPlainChat(messages: Message[]): Message[] {
  return messages.map((message) => {
    if (message.role === "tool") {
      return { role: "user", content: `Risultato del tool ${message.name ?? ""}:\n${message.content}` };
    }
    if (message.role === "assistant" && message.toolCalls?.length) {
      const blocks = message.toolCalls
        .map((call) => `\`\`\`xevion-tool\n${JSON.stringify({ tool: call.name, arguments: call.arguments })}\n\`\`\``)
        .join("\n");
      const text = message.content.includes("```xevion-tool") ? message.content : `${message.content}\n${blocks}`.trim();
      return { role: "assistant", content: text };
    }
    return message;
  });
}

export interface Envelope {
  calls: ToolCall[];
  final?: string;
}

function fromObject(value: unknown): Envelope | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const record = value as Record<string, unknown>;
  if (typeof record.final === "string") return { calls: [], final: record.final };
  const name = typeof record.tool === "string" ? record.tool : undefined;
  if (!name) return undefined;
  const raw = record.arguments ?? record.args ?? record.parameters;
  const args = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  return {
    calls: [{ id: `fb_${Math.random().toString(36).slice(2)}`, name, arguments: args }],
  };
}

export function parseToolEnvelope(text: string): Envelope {
  const calls: ToolCall[] = [];
  let final: string | undefined;
  const fenced = /```xevion-tool\s*([\s\S]*?)```/g;
  let match: RegExpExecArray | null;
  while ((match = fenced.exec(text)) !== null) {
    try {
      const parsed = fromObject(JSON.parse(match[1].trim()) as unknown);
      if (parsed) {
        calls.push(...parsed.calls);
        final = parsed.final ?? final;
      }
    } catch {
      // blocco non valido: ignorato
    }
  }
  if (calls.length === 0 && final === undefined) {
    const trimmed = text.trim();
    if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
      try {
        const parsed = fromObject(JSON.parse(trimmed) as unknown);
        if (parsed) {
          calls.push(...parsed.calls);
          final = parsed.final;
        }
      } catch {
        // testo normale
      }
    }
  }
  return { calls, final };
}
