import { createInterface } from "node:readline/promises";
export function createPrompter() {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: process.stdin.isTTY });
    const interactive = Boolean(process.stdin.isTTY);
    let muted = false;
    const internal = rl;
    const original = internal._writeToOutput?.bind(rl);
    if (original) {
        internal._writeToOutput = (text) => {
            if (!muted) {
                original(text);
                return;
            }
            // mostra solo il ritorno a capo, mai i caratteri della chiave
            if (text.includes("\n") || text.includes("\r"))
                original("\n");
        };
    }
    const ask = async (question, options = {}) => (await rl.question(question, options.signal ? { signal: options.signal } : {})).trim();
    return {
        rl,
        interactive,
        ask,
        async secret(question) {
            process.stdout.write(question);
            muted = Boolean(original) && interactive;
            try {
                return (await rl.question("")).trim();
            }
            finally {
                muted = false;
            }
        },
        async confirm(question, defaultYes = true) {
            if (!interactive)
                return false;
            const answer = (await ask(`${question} ${defaultYes ? "[S/n]" : "[s/N]"}: `)).toLowerCase();
            if (!answer)
                return defaultYes;
            return ["s", "si", "sì", "y", "yes"].includes(answer);
        },
        close() {
            rl.close();
        },
    };
}
//# sourceMappingURL=prompt.js.map