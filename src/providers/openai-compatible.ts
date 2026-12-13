import type { Message, Provider, ProviderEvent, StreamOptions, ToolCall, ToolParam } from "./types.js";
import { estimateCost } from "./registry.js";
import { ToolsUnsupportedError, fetchWithRetry } from "./http.js";

type Incoming = {
  choices?: Array<{
    delta?: { content?: string; tool_calls?: Array<{ index: number; id?: string; type?: string; function?: { name?: string; arguments?: string } }> };
    finish_reason?: string | null;
  }>;
  usage?: { prompt_tokens?: number; completion_tokens?: number };
};

function toMessage(message: Message): Record<string, unknown> {
  if (message.role === "assistant" && message.toolCalls?.length) {
    return {
      role: "assistant",
      content: message.content || null,
      tool_calls: message.toolCalls.map((call) => ({
        id: call.id,
        type: "function",
        function: { name: call.name, arguments: JSON.stringify(call.arguments) },
      })),
    };
  }
  if (message.role === "tool") {
    return { role: "tool", tool_call_id: message.toolCallId ?? "", content: message.content };
  }
  return { role: message.role, content: message.content };
}

function parseCall(partial: { id?: string; name?: string; arguments: string }): ToolCall | undefined {
  if (!partial.name) return undefined;
  let args: Record<string, unknown> = {};
  try {
    const parsed: unknown = JSON.parse(partial.arguments || "{}");
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) args = parsed as Record<string, unknown>;
  } catch {
    return undefined;
  }
  return { id: partial.id ?? `call_${Math.random().toString(36).slice(2)}`, name: partial.name, arguments: args };
}

async function* sseEvents(response: Response, signal?: AbortSignal): AsyncGenerator<string> {
  const reader = response.body?.getReader();
  if (!reader) return;
  const decoder = new TextDecoder();
  let buffer = "";
  const onAbort = (): void => {
    void reader.cancel().catch(() => undefined);
  };
  signal?.addEventListener("abort", onAbort, { once: true });
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, "\n");
      let split: number;
      while ((split = buffer.indexOf("\n\n")) >= 0) {
        const event = buffer.slice(0, split);
        buffer = buffer.slice(split + 2);
        for (const line of event.split("\n")) {
          if (line.startsWith("data:")) yield line.slice(5).trim();
        }
      }
    }
  } finally {
    signal?.removeEventListener("abort", onAbort);
    reader.releaseLock();
  }
}

export const openAICompatibleProvider: Provider = {
  id: "openai-compatible",
  async *stream(messages, tools: ToolParam[], opts: StreamOptions): AsyncIterable<ProviderEvent> {
    const base = (opts.baseUrl ?? "https://api.openai.com/v1").replace(/\/$/, "");
    const headers: Record<string, string> = { "content-type": "application/json" };
    if (opts.apiKey) headers.authorization = `Bearer ${opts.apiKey}`;
    const body: Record<string, unknown> = {
      model: opts.model,
      messages: messages.map(toMessage),
      stream: true,
      stream_options: { include_usage: true },
    };
    if (tools.length > 0) {
      body.tools = tools.map((tool) => ({
        type: "function",
        function: { name: tool.name, description: tool.description, parameters: tool.parameters },
      }));
    }
    if (opts.format === "json") body.response_format = { type: "json_object" };
    if (opts.temperature !== undefined) body.temperature = opts.temperature;
    if (opts.maxTokens !== undefined) body.max_tokens = opts.maxTokens;

    let response: Response;
    try {
      response = await fetchWithRetry(
        `${base}/chat/completions`,
        { method: "POST", headers, body: JSON.stringify(body), signal: opts.signal },
        { signal: opts.signal, onRetry: opts.onNotice },
      );
    } catch (error) {
      if ((error as Error).name === "AbortError" || opts.signal?.aborted) return;
      if (error instanceof ToolsUnsupportedError) throw error;
      if (error instanceof TypeError) {
        throw new Error(`Connessione a ${base} non riuscita: ${(error.cause as Error | undefined)?.message ?? error.message}`);
      }
      throw error;
    }
    const partials = new Map<number, { id?: string; name?: string; arguments: string }>();
    for await (const data of sseEvents(response, opts.signal)) {
      if (data === "[DONE]") break;
      let chunk: Incoming;
      try {
        chunk = JSON.parse(data) as Incoming;
      } catch {
        continue;
      }
      for (const choice of chunk.choices ?? []) {
        if (choice.delta?.content) yield { type: "delta", text: choice.delta.content };
        for (const delta of choice.delta?.tool_calls ?? []) {
          const current = partials.get(delta.index) ?? { arguments: "" };
          if (delta.id) current.id = delta.id;
          if (delta.function?.name) current.name = delta.function.name;
          if (delta.function?.arguments) current.arguments += delta.function.arguments;
          partials.set(delta.index, current);
        }
        if (choice.finish_reason) yield { type: "done", finishReason: choice.finish_reason };
      }
      if (chunk.usage) {
        const input = chunk.usage.prompt_tokens ?? 0;
        const output = chunk.usage.completion_tokens ?? 0;
        yield { type: "usage", inputTokens: input, outputTokens: output, costUsd: estimateCost(opts.model, input, output) };
      }
    }
    for (const partial of partials.values()) {
      const call = parseCall(partial);
      if (call) yield { type: "tool_call", call };
    }
  },
};
