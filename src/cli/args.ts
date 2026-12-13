export type Command = "run" | "interactive" | "help" | "version" | "sessions" | "setup" | "models" | "auth" | "providers" | "connect";

export interface CliArgs {
  command: Command;
  /** Argomenti posizionali dopo il comando (es. `auth login openrouter`). */
  rest: string[];
  prompt?: string;
  model?: string;
  provider?: string;
  baseUrl?: string;
  session?: string;
  apiKeyEnv?: string;
  ascii: boolean;
  yes: boolean;
  fallback: boolean;
  free: boolean;
  continueLast: boolean;
}

const COMMANDS: Record<string, Command> = {
  run: "run",
  sessions: "sessions",
  setup: "setup",
  models: "models",
  auth: "auth",
  providers: "providers",
  connect: "connect",
};

function value(argv: string[], index: number, flag: string): string {
  const next = argv[index];
  if (next === undefined || next.startsWith("-")) throw new Error(`${flag} richiede un valore`);
  return next;
}

export function parseArgs(argv: string[]): CliArgs {
  const result: CliArgs = {
    command: "interactive",
    rest: [],
    ascii: false,
    yes: false,
    fallback: false,
    free: false,
    continueLast: false,
  };
  const positional: string[] = [];
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") result.command = "help";
    else if (arg === "--version" || arg === "-v") result.command = "version";
    else if (arg === "--ascii") result.ascii = true;
    else if (arg === "--yes" || arg === "-y") result.yes = true;
    else if (arg === "--fallback") result.fallback = true;
    else if (arg === "--free") result.free = true;
    else if (arg === "--continue" || arg === "-c") result.continueLast = true;
    else if (arg === "--model" || arg === "-m") result.model = value(argv, ++i, arg);
    else if (arg === "--provider" || arg === "-p") result.provider = value(argv, ++i, arg);
    else if (arg === "--base-url") result.baseUrl = value(argv, ++i, arg);
    else if (arg === "--session" || arg === "-s") result.session = value(argv, ++i, arg);
    else if (arg === "--api-key-env") result.apiKeyEnv = value(argv, ++i, arg);
    else if (arg === "--") {
      positional.push(...argv.slice(i + 1));
      break;
    }
    else if (arg.startsWith("-") && arg.length > 1) throw new Error(`Opzione sconosciuta: ${arg}. Vedi xevion --help`);
    else positional.push(arg);
  }
  if (result.command === "interactive" && positional.length > 0 && COMMANDS[positional[0]]) {
    result.command = COMMANDS[positional.shift()!];
  }
  if (result.command === "run") result.prompt = positional.join(" ") || undefined;
  else if (result.command === "interactive" && positional.length > 0) {
    // `xevion "fai X"` equivale a una sessione che parte con quel messaggio
    result.prompt = positional.join(" ");
  } else result.rest = positional;
  return result;
}

export const HELP = `xevion - agente di coding da terminale, gratis in locale o con provider cloud gratuiti

Uso:
  xevion                         sessione interattiva
  xevion "prompt"                sessione interattiva che parte con un messaggio
  xevion run "prompt"            esegue un task e termina
  xevion connect                 sceglie provider, chiave e modello
  xevion providers               elenca i provider (gratuiti e non)
  xevion models [--free]         elenca i modelli del provider corrente
  xevion auth login [provider]   salva una chiave API
  xevion auth logout <provider>  rimuove una chiave salvata
  xevion auth list               mostra le chiavi configurate
  xevion setup                   installa/ripara Ollama e il modello locale
  xevion sessions                elenca le sessioni salvate

Opzioni:
  -p, --provider ID          ollama, openrouter, groq, gemini, cerebras, mistral,
                             lmstudio, openai, anthropic, custom
  -m, --model MODELLO        sovrascrive il modello configurato
      --base-url URL         endpoint del provider
      --api-key-env NOME     variabile d'ambiente con la chiave
  -s, --session ID           riprende una sessione
  -c, --continue             riprende l'ultima sessione di questa cartella
      --free                 con \`models\`: solo modelli gratuiti
      --fallback             forza il protocollo tool-call testuale
      --ascii                interfaccia solo ASCII
  -y, --yes                  accetta automaticamente i permessi
  -h, --help                 questa guida
  -v, --version              versione

Comandi in sessione:
  /connect            cambia provider e modello (wizard)
  /models [filtro]    modelli disponibili (/models free per i gratuiti)
  /model NOME         cambia modello
  /new /sessions /cost /undo /compact /export /help /quit
  Ctrl+C interrompe la risposta in corso; a prompt vuoto esce.`;
