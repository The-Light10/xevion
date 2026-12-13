import { decide } from "../permissions/policy.js";
import { toolSpec } from "../tools/types.js";
import { redact } from "../security/redact.js";
import { fallbackInstructions, parseToolEnvelope, toPlainChat } from "./fallback.js";
import { ToolsUnsupportedError } from "../providers/http.js";
export async function runLoop(options) {
    const { provider, tools, policy, ask, emit, signal } = options;
    const messages = [...options.messages];
    const usage = { inputTokens: 0, outputTokens: 0, costUsd: 0 };
    let interrupted = false;
    let steps = 0;
    let fallback = Boolean(options.fallbackToolCalling);
    let fallbackActivated = false;
    const specs = tools.map(toolSpec);
    for (let step = 0; step < options.maxSteps; step += 1) {
        if (signal?.aborted) {
            interrupted = true;
            break;
        }
        steps = step + 1;
        if (messages.length > options.contextMessages) {
            const system = messages[0]?.role === "system" ? [messages[0]] : [];
            const tail = messages.slice(-(options.contextMessages - system.length));
            // un risultato di tool senza la chiamata che lo precede e' rifiutato dai provider
            while (tail.length > 1 && tail[0].role === "tool")
                tail.shift();
            const removed = messages.length - system.length - tail.length;
            messages.splice(0, messages.length, ...system, ...tail);
            if (removed > 0)
                emit({ type: "info", text: `Contesto compattato: ${removed} messaggi rimossi` });
        }
        const streamOpts = {
            model: options.model,
            apiKey: options.apiKey,
            baseUrl: options.baseUrl,
            format: "auto",
            signal,
            onNotice: (text) => emit({ type: "info", text }),
        };
        let text = "";
        let calls = [];
        let final;
        const outgoing = fallback ? toPlainChat(messages) : messages;
        try {
            for await (const event of provider.stream(outgoing, fallback ? [] : specs, streamOpts)) {
                if (signal?.aborted) {
                    interrupted = true;
                    break;
                }
                if (event.type === "delta") {
                    text += event.text;
                    emit({ type: "text", text: event.text });
                }
                else if (event.type === "tool_call") {
                    calls.push(event.call);
                }
                else if (event.type === "usage") {
                    usage.inputTokens += event.inputTokens;
                    usage.outputTokens += event.outputTokens;
                    usage.costUsd += event.costUsd ?? 0;
                    emit({ type: "usage", ...usage });
                }
            }
        }
        catch (error) {
            if (signal?.aborted)
                interrupted = true;
            else if (error instanceof ToolsUnsupportedError && !fallback && text === "") {
                fallback = true;
                fallbackActivated = true;
                const note = fallbackInstructions(specs);
                if (messages[0]?.role === "system")
                    messages[0] = { ...messages[0], content: `${messages[0].content}\n\n${note}` };
                else
                    messages.unshift({ role: "system", content: note });
                emit({ type: "info", text: "Il modello non supporta i tool nativi: passo al protocollo testuale" });
                step -= 1;
                continue;
            }
            else
                emit({ type: "error", text: error.message });
            break;
        }
        if (interrupted)
            break;
        if (fallback && calls.length === 0) {
            const envelope = parseToolEnvelope(text);
            calls = envelope.calls;
            final = envelope.final;
        }
        if (calls.length === 0) {
            messages.push({ role: "assistant", content: final ?? text });
            break;
        }
        if (text && !text.endsWith("\n"))
            emit({ type: "text", text: "\n" });
        messages.push({ role: "assistant", content: text, toolCalls: calls });
        for (const call of calls) {
            if (signal?.aborted) {
                interrupted = true;
                break;
            }
            const tool = tools.find((item) => item.name === call.name);
            if (!tool) {
                messages.push({
                    role: "tool",
                    name: call.name,
                    toolCallId: call.id,
                    content: redact(`Tool sconosciuto: ${call.name}`),
                });
                continue;
            }
            emit({ type: "tool", status: "start", name: tool.name, detail: JSON.stringify(call.arguments) });
            let result;
            const parsed = tool.parse(call.arguments);
            if (!parsed.ok) {
                result = `Argomenti non validi: ${parsed.error}`;
                emit({ type: "tool", status: "end", name: tool.name, ok: false, detail: result });
            }
            else {
                const ctx = {
                    cwd: options.cwd,
                    emit: (line) => emit({ type: "info", text: line }),
                    signal,
                };
                let preview = JSON.stringify(parsed.value, null, 2);
                try {
                    if (tool.preview)
                        preview = tool.preview(parsed.value, ctx);
                }
                catch {
                    // l'errore vero emergera' dall'esecuzione del tool
                }
                const request = { tool: tool.name, args: parsed.value, preview };
                const decision = decide(policy, request);
                const granted = decision === "allow" || (decision === "ask" && (await ask(request)));
                if (!granted) {
                    result = "Operazione negata dall'utente";
                    emit({ type: "tool", status: "end", name: tool.name, ok: false, detail: result });
                }
                else {
                    try {
                        result = await tool.run(parsed.value, ctx);
                        emit({ type: "tool", status: "end", name: tool.name, ok: true });
                    }
                    catch (error) {
                        result = `Errore: ${error.message}`;
                        emit({ type: "tool", status: "end", name: tool.name, ok: false, detail: result });
                    }
                }
            }
            const safeResult = redact(result).slice(0, 20000);
            messages.push({ role: "tool", name: call.name, toolCallId: call.id, content: safeResult });
        }
    }
    emit({ type: "done" });
    if (steps >= options.maxSteps && messages.at(-1)?.role === "tool") {
        emit({ type: "info", text: `Raggiunto il limite di ${options.maxSteps} passi: scrivi "continua" per proseguire` });
    }
    return { messages, usage, steps, interrupted, fallbackActivated };
}
//# sourceMappingURL=loop.js.map