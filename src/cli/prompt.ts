import { createInterface, type Interface } from "node:readline/promises";

// Un'unica interfaccia readline per tutto il processo: due interfacce aperte
// sullo stesso stdin duplicherebbero ogni tasto premuto.

export interface Prompter {
  ask(question: string, options?: { signal?: AbortSignal }): Promise<string>;
  secret(question: string): Promise<string>;
  confirm(question: string, defaultYes?: boolean): Promise<boolean>;
  readonly interactive: boolean;
  readonly rl: Interface;
  close(): void;
}

export function createPrompter(): Prompter {
  const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: process.stdin.isTTY });
  const interactive = Boolean(process.stdin.isTTY);
  let muted = false;
  const internal = rl as unknown as { _writeToOutput?: (text: string) => void; output?: NodeJS.WritableStream };
  const original = internal._writeToOutput?.bind(rl);
  if (original) {
    internal._writeToOutput = (text: string): void => {
      if (!muted) {
        original(text);
        return;
      }
      // mostra solo il ritorno a capo, mai i caratteri della chiave
      if (text.includes("\n") || text.includes("\r")) original("\n");
    };
  }

  const ask = async (question: string, options: { signal?: AbortSignal } = {}): Promise<string> =>
    (await rl.question(question, options.signal ? { signal: options.signal } : {})).trim();

  return {
    rl,
    interactive,
    ask,
    async secret(question: string): Promise<string> {
      process.stdout.write(question);
      muted = Boolean(original) && interactive;
      try {
        return (await rl.question("")).trim();
      } finally {
        muted = false;
      }
    },
    async confirm(question: string, defaultYes = true): Promise<boolean> {
      if (!interactive) return false;
      const answer = (await ask(`${question} ${defaultYes ? "[S/n]" : "[s/N]"}: `)).toLowerCase();
      if (!answer) return defaultYes;
      return ["s", "si", "sì", "y", "yes"].includes(answer);
    },
    close(): void {
      rl.close();
    },
  };
}
