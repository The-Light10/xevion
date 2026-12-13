import { configExists, loadConfig } from "../config/load.js";
import type { XevionConfig } from "../config/schema.js";
import { connect, persistConnection, type Connection } from "./connect.js";
import type { Prompter } from "./prompt.js";

export interface FirstRun {
  config: XevionConfig;
  sessionKey?: string;
}

export async function ensureFirstRun(cwd: string, prompter: Prompter): Promise<FirstRun> {
  if (configExists()) return { config: loadConfig(cwd) };
  if (!prompter.interactive) {
    // senza terminale non si puo' chiedere nulla: default locale e gratuito
    return { config: loadConfig(cwd) };
  }
  console.log("Benvenuto in Xevion. Scegli dove far girare il modello.");
  console.log("Tutti i provider segnati [gratis] si usano senza pagare; quelli [locale] anche offline.");
  const connection: Connection = await connect(prompter);
  const config = persistConnection(connection, cwd);
  console.log(`Configurazione salvata. Puoi cambiarla in qualsiasi momento con /connect.`);
  return { config, sessionKey: connection.sessionKey };
}
