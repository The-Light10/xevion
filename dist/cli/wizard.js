import { configExists, loadConfig } from "../config/load.js";
import { connect, persistConnection } from "./connect.js";
export async function ensureFirstRun(cwd, prompter) {
    if (configExists())
        return { config: loadConfig(cwd) };
    if (!prompter.interactive) {
        // senza terminale non si puo' chiedere nulla: default locale e gratuito
        return { config: loadConfig(cwd) };
    }
    console.log("Benvenuto in Xevion. Scegli dove far girare il modello.");
    console.log("Tutti i provider segnati [gratis] si usano senza pagare; quelli [locale] anche offline.");
    const connection = await connect(prompter);
    const config = persistConnection(connection, cwd);
    console.log(`Configurazione salvata. Puoi cambiarla in qualsiasi momento con /connect.`);
    return { config, sessionKey: connection.sessionKey };
}
//# sourceMappingURL=wizard.js.map