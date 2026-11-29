import { ensureOllamaRuntime, findOllamaBinary } from "./runtime/ollama.js";
async function main() {
    if (process.env.CI || process.env.XEVION_SKIP_RUNTIME === "1")
        return;
    const globalInstall = process.env.npm_config_global === "true" || process.env.npm_config_location === "global";
    if (!globalInstall)
        return;
    if (findOllamaBinary()) {
        console.log("xevion: runtime locale di Ollama già disponibile.");
        return;
    }
    console.log("xevion: installo il runtime locale di Ollama (~180 MB)...");
    try {
        const runtime = await ensureOllamaRuntime({
            onProgress: (line) => console.log(`xevion: ${line}`),
        });
        console.log(`xevion: runtime locale pronto (${runtime.binary}).`);
    }
    catch (error) {
        console.warn(`xevion: runtime locale non installato: ${error.message}`);
        console.warn("xevion: verrà scaricato al primo avvio con `xevion setup`.");
    }
}
void main();
//# sourceMappingURL=postinstall.js.map