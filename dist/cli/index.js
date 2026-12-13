#!/usr/bin/env node
import { writeFileSync } from "node:fs";
import { platform } from "node:os";
import { HELP, parseArgs } from "./args.js";
import { ensureFirstRun } from "./wizard.js";
import { ensureLocalRuntime } from "./setup.js";
import { connect, describeProviders, persistConnection } from "./connect.js";
import { createPrompter } from "./prompt.js";
import { VERSION } from "../version.js";
import { configSchema } from "../config/schema.js";
import { loadConfig, loadInstructions } from "../config/load.js";
import { authPath, removeKey, resolveApiKey, saveKey, storedProviders } from "../auth/store.js";
import { getProvider } from "../providers/factory.js";
import { findModel } from "../providers/registry.js";
import { fetchModels } from "../providers/catalog.js";
import { PRESETS, findPreset, getPreset } from "../providers/presets.js";
import { SYSTEM_PROMPT } from "../providers/types.js";
import { fallbackInstructions } from "../core/fallback.js";
import { runLoop } from "../core/loop.js";
import { allTools, toolSpec } from "../tools/index.js";
import { decide, defaultPolicy } from "../permissions/policy.js";
import { Renderer } from "../tui/render.js";
import { appendMessages, createSession, exportMarkdown, latestSessionFor, listSessions, readSession, rewriteSession, } from "../sessions/store.js";
import { redact, registerSecret } from "../security/redact.js";
/** Applica le opzioni da riga di comando alla configurazione caricata. */
function applyOverrides(config, args) {
    if (!args.model && !args.provider && !args.baseUrl && !args.apiKeyEnv)
        return config;
    const switching = args.provider !== undefined && findPreset(args.provider)?.id !== config.provider;
    const preset = args.provider ? getPreset(args.provider) : undefined;
    return configSchema.parse({
        ...config,
        provider: preset?.id ?? config.provider,
        model: args.model ?? (switching ? preset.defaultModel : config.model),
        baseUrl: args.baseUrl ?? (switching ? undefined : config.baseUrl),
        apiKeyEnv: args.apiKeyEnv ?? (switching ? undefined : config.apiKeyEnv),
    });
}
function buildInstructions(cwd, fallback) {
    const project = loadInstructions(cwd);
    return [
        SYSTEM_PROMPT,
        `Ambiente:\n- cartella di lavoro: ${cwd}\n- sistema operativo: ${platform()}\n- data: ${new Date().toISOString().slice(0, 10)}`,
        fallback ? fallbackInstructions(allTools.map(toolSpec)) : "",
        project ? `Istruzioni del progetto (AGENTS.md):\n${project}` : "",
    ]
        .filter(Boolean)
        .join("\n\n");
}
function printModels(models, current) {
    models.forEach((model, index) => {
        const flags = [model.free ? "gratis" : "a pagamento", model.tools === false ? "senza tool nativi" : model.tools ? "tool" : ""]
            .filter(Boolean)
            .join(", ");
        const ctx = model.context ? ` ctx ${Math.round(model.context / 1000)}k` : "";
        const mark = model.id === current ? "*" : " ";
        console.log(`${mark}${String(index + 1).padStart(3)}) ${model.id}  (${flags}${ctx})`);
    });
}
async function listModelsFor(config, onlyFree, filter) {
    const preset = getPreset(config.provider);
    const key = resolveApiKey(config.provider, config.apiKeyEnv).key;
    let models = await fetchModels(preset, config.baseUrl, key);
    if (onlyFree)
        models = models.filter((model) => model.free);
    if (filter)
        models = models.filter((model) => model.id.toLowerCase().includes(filter.toLowerCase()));
    return models;
}
async function authCommand(args, prompter) {
    const [action = "list", target] = args.rest;
    if (action === "list") {
        console.log(`File chiavi: ${authPath()}`);
        const stored = new Set(storedProviders());
        for (const preset of PRESETS.filter((item) => item.apiKeyEnv)) {
            const resolved = resolveApiKey(preset.id);
            const state = resolved.source === "env" ? `da ${resolved.envName}` : stored.has(preset.id) ? "salvata" : "-";
            console.log(`  ${preset.id.padEnd(12)} ${state}`);
        }
        return 0;
    }
    if (action === "logout") {
        if (!target)
            throw new Error("Uso: xevion auth logout <provider>");
        const id = getPreset(target).id;
        console.log(removeKey(id) ? `Chiave di ${id} rimossa.` : `Nessuna chiave salvata per ${id}.`);
        return 0;
    }
    if (action === "login") {
        let preset = target ? getPreset(target) : undefined;
        if (!preset) {
            const keyed = PRESETS.filter((item) => item.apiKeyEnv);
            keyed.forEach((item, index) => console.log(`  ${index + 1}) ${item.label.padEnd(16)} ${item.free ? "[gratis]" : "[a pagamento]"} ${item.keyUrl ?? ""}`));
            const answer = await prompter.ask("Provider: ");
            preset = keyed[Number(answer) - 1] ?? findPreset(answer);
            if (!preset)
                throw new Error("Provider non valido");
        }
        if (preset.keyUrl)
            console.log(`Crea la chiave qui: ${preset.keyUrl}`);
        const key = await prompter.secret(`Chiave per ${preset.label}: `);
        if (!key)
            throw new Error("Nessuna chiave inserita");
        saveKey(preset.id, key);
        console.log(`Chiave salvata in ${authPath()} (permessi 600). La variabile ${preset.apiKeyEnv} ha comunque la precedenza.`);
        return 0;
    }
    throw new Error("Uso: xevion auth login|logout|list");
}
async function main() {
    const args = parseArgs(process.argv.slice(2));
    if (args.command === "help") {
        console.log(HELP);
        return 0;
    }
    if (args.command === "version") {
        console.log(`xevion ${VERSION}`);
        return 0;
    }
    if (args.command === "sessions") {
        for (const session of listSessions()) {
            console.log(`${session.id}  ${session.provider}/${session.model}  ${session.createdAt}  ${session.cwd}`);
        }
        return 0;
    }
    if (args.command === "providers") {
        console.log(describeProviders());
        return 0;
    }
    const cwd = process.cwd();
    if (args.command === "models") {
        const config = applyOverrides(loadConfig(cwd), args);
        const models = await listModelsFor(config, args.free, args.rest[0]);
        console.log(`${getPreset(config.provider).label}: ${models.length} modelli${args.free ? " gratuiti" : ""}`);
        printModels(models, config.model);
        return 0;
    }
    const prompter = createPrompter();
    try {
        if (args.command === "auth")
            return await authCommand(args, prompter);
        if (args.command === "connect") {
            const connection = await connect(prompter, loadConfig(cwd));
            const config = persistConnection(connection, cwd);
            await ensureLocalRuntime(config, { autoYes: args.yes, confirm: (q) => prompter.confirm(q) });
            console.log(`Pronto: ${config.provider}/${config.model}`);
            return 0;
        }
        if (args.command === "setup") {
            const config = applyOverrides(loadConfig(cwd), args);
            await ensureLocalRuntime(config, { autoYes: args.yes, confirm: (q) => prompter.confirm(q) });
            console.log("Runtime locale pronto.");
            return 0;
        }
        return await session(args, cwd, prompter);
    }
    finally {
        prompter.close();
    }
}
async function session(args, cwd, prompter) {
    // con --provider esplicito non serve il wizard: si usa quanto indicato
    const first = args.provider ? { config: loadConfig(cwd), sessionKey: undefined } : await ensureFirstRun(cwd, prompter);
    let config = applyOverrides(first.config, args);
    let sessionKey = first.sessionKey;
    const renderer = new Renderer(args.ascii || config.asciiOnly);
    const confirm = (question) => prompter.confirm(question);
    const apiKey = () => {
        const key = sessionKey ?? resolveApiKey(config.provider, config.apiKeyEnv).key;
        registerSecret(key);
        return key;
    };
    const needsFallback = () => args.fallback || findModel(config.model)?.toolCalling === false;
    let fallback = needsFallback();
    const prepare = async () => {
        await ensureLocalRuntime(config, { autoYes: args.yes, confirm });
        const preset = getPreset(config.provider);
        if (preset.apiKeyEnv && !apiKey()) {
            console.log(renderer.warn(`Nessuna chiave per ${preset.label}: usa /connect, \`xevion auth login ${preset.id}\` o esporta ${preset.apiKeyEnv}.`));
        }
    };
    await prepare();
    const header = () => {
        const preset = getPreset(config.provider);
        return renderer.header(config.model, preset.id, preset.local ? "locale" : preset.free ? "gratis" : "cloud", usage.costUsd);
    };
    let meta;
    const resumeId = args.session ?? (args.continueLast ? latestSessionFor(cwd)?.id : undefined);
    const resumed = resumeId ? readSession(resumeId) : undefined;
    if (resumeId && !resumed?.meta)
        throw new Error(`Sessione ${resumeId} non trovata`);
    meta = resumed?.meta ?? createSession({ cwd, model: config.model, provider: config.provider });
    let messages = resumed && resumed.messages.length > 0 ? resumed.messages : [{ role: "system", content: buildInstructions(cwd, fallback) }];
    const history = [];
    const usage = { inputTokens: 0, outputTokens: 0, costUsd: 0 };
    // regole dell'utente prima di quelle predefinite: la prima che corrisponde vince
    let policy = { default: config.defaultPermission, rules: [...config.rules, ...defaultPolicy().rules] };
    let running;
    let atLineStart = true;
    let failed = false;
    const write = (text) => {
        if (!text)
            return;
        process.stdout.write(text);
        atLineStart = text.endsWith("\n");
    };
    const line = (text) => {
        if (!atLineStart)
            write("\n");
        write(`${text}\n`);
    };
    const emit = (event) => {
        if (event.type === "usage") {
            usage.inputTokens = event.inputTokens;
            usage.outputTokens = event.outputTokens;
            usage.costUsd = event.costUsd;
            return;
        }
        if (event.type === "error")
            failed = true;
        const rendered = renderer.event(event);
        if (!rendered)
            return;
        if (event.type === "text")
            write(rendered);
        else
            line(rendered);
    };
    const ask = async (request) => {
        if (args.yes)
            return true;
        if (!prompter.interactive) {
            line(renderer.warn(`Permesso negato per ${request.tool}: serve un terminale interattivo o --yes.`));
            return false;
        }
        const preview = redact(request.preview ?? JSON.stringify(request.args));
        line(`${renderer.title(`Consentire ${request.tool}?`)}\n${renderer.diff(preview)}`);
        try {
            const answer = (await prompter.ask("[s]i · [n]o · [a] sempre per questa sessione: ", { signal: running?.signal })).toLowerCase();
            atLineStart = true;
            if (answer === "a") {
                policy = { ...policy, rules: [{ tool: request.tool, decision: "allow" }, ...policy.rules] };
                return true;
            }
            return answer === "s" || answer === "si" || answer === "y" || answer === "sì";
        }
        catch {
            return false;
        }
    };
    const execute = async (prompt) => {
        if (!prompt.trim())
            return;
        history.push([...messages]);
        const before = messages.length;
        messages = [...messages, { role: "user", content: prompt.trim() }];
        running = new AbortController();
        try {
            const result = await runLoop({
                provider: getProvider(config.provider),
                cwd,
                messages,
                tools: allTools,
                policy,
                model: config.model,
                apiKey: apiKey(),
                baseUrl: config.baseUrl,
                maxSteps: config.maxSteps,
                contextMessages: config.contextMessages,
                fallbackToolCalling: fallback,
                ask: (request) => (decide(policy, request) === "allow" ? Promise.resolve(true) : ask(request)),
                emit,
                signal: running.signal,
            });
            if (result.fallbackActivated)
                fallback = true;
            const compacted = result.messages.length < before;
            messages = result.messages;
            if (compacted)
                rewriteSession(meta, messages);
            else
                appendMessages(meta.id, messages.slice(before));
            if (!atLineStart)
                write("\n");
            if (result.interrupted)
                line(renderer.warn("Interrotto."));
            if (usage.inputTokens || usage.outputTokens)
                line(renderer.usage(usage, getPreset(config.provider).local));
        }
        finally {
            running = undefined;
        }
    };
    prompter.rl.on("SIGINT", () => {
        if (running) {
            running.abort();
            return;
        }
        write("\n");
        prompter.close();
        process.exit(0);
    });
    prompter.rl.on("close", () => {
        if (!running && args.command !== "run") {
            write("\n");
            process.exit(0);
        }
    });
    console.log(header());
    console.log(renderer.dim(`Sessione ${meta.id}${resumed ? " (ripresa)" : ""} · /help per i comandi · Ctrl+C interrompe`));
    if (args.command === "run") {
        if (!args.prompt) {
            console.error('Uso: xevion run "prompt"');
            return 1;
        }
        await execute(args.prompt);
        return failed ? 1 : 0;
    }
    if (args.prompt)
        await execute(args.prompt);
    let lastListed = [];
    for (;;) {
        let input;
        try {
            input = await prompter.ask(`\n${renderer.prompt()}`);
        }
        catch {
            break;
        }
        atLineStart = true;
        if (!input)
            continue;
        if (!input.startsWith("/")) {
            await execute(input);
            continue;
        }
        const [command, ...restParts] = input.split(/\s+/);
        const rest = restParts.join(" ");
        switch (command) {
            case "/quit":
            case "/exit":
                return 0;
            case "/help":
                console.log(HELP);
                break;
            case "/providers":
                console.log(describeProviders());
                break;
            case "/models": {
                try {
                    const onlyFree = rest === "free" || rest === "gratis";
                    lastListed = await listModelsFor(config, onlyFree, onlyFree ? undefined : rest || undefined);
                    printModels(lastListed.slice(0, 80), config.model);
                    if (lastListed.length > 80)
                        console.log(`... e altri ${lastListed.length - 80}. Filtra con /models <testo>.`);
                    console.log(renderer.dim("Cambia con /model <numero o nome>."));
                }
                catch (error) {
                    console.log(renderer.warn(error.message));
                }
                break;
            }
            case "/model": {
                if (!rest) {
                    console.log(`Modello: ${config.provider}/${config.model}`);
                    break;
                }
                const chosen = lastListed[Number(rest) - 1]?.id ?? rest;
                config = configSchema.parse({ ...config, model: chosen });
                fallback = needsFallback();
                await ensureLocalRuntime(config, { autoYes: args.yes, confirm }).catch((error) => console.log(renderer.warn(error.message)));
                console.log(header());
                break;
            }
            case "/connect": {
                try {
                    const connection = await connect(prompter, config);
                    config = applyOverrides(persistConnection(connection, cwd), { ...args, provider: undefined, model: undefined, baseUrl: undefined, apiKeyEnv: undefined });
                    sessionKey = connection.sessionKey;
                    fallback = needsFallback();
                    await prepare();
                    console.log(header());
                }
                catch (error) {
                    console.log(renderer.warn(error.message));
                }
                break;
            }
            case "/sessions":
                for (const item of listSessions())
                    console.log(`${item.id}  ${item.provider}/${item.model}  ${item.createdAt}  ${item.cwd}`);
                break;
            case "/cost":
                console.log(renderer.usage(usage, getPreset(config.provider).local));
                break;
            case "/undo": {
                const previous = history.pop();
                if (previous) {
                    messages = previous;
                    rewriteSession(meta, messages);
                    console.log("Ultimo turno annullato (le modifiche ai file restano: controlla con git).");
                }
                else
                    console.log("Niente da annullare.");
                break;
            }
            case "/compact": {
                const tail = messages.slice(1).slice(-20);
                while (tail.length > 1 && tail[0].role === "tool")
                    tail.shift();
                messages = [messages[0], ...tail];
                rewriteSession(meta, messages);
                console.log("Contesto compattato.");
                break;
            }
            case "/new":
                history.length = 0;
                meta = createSession({ cwd, model: config.model, provider: config.provider });
                messages = [{ role: "system", content: buildInstructions(cwd, fallback) }];
                console.log(`Nuova sessione ${meta.id}.`);
                break;
            case "/export": {
                const path = `xevion-${meta.id}.md`;
                writeFileSync(path, exportMarkdown(meta.id), "utf8");
                console.log(`Esportato in ${path}`);
                break;
            }
            default:
                console.log("Comando sconosciuto. /help per la lista.");
        }
    }
    return 0;
}
main()
    .then((code) => process.exit(code))
    .catch((error) => {
    if (error.name === "AbortError") {
        console.error("\nAnnullato.");
        process.exit(130);
    }
    console.error(redact(`xevion: ${error.message}`));
    process.exit(1);
});
//# sourceMappingURL=index.js.map