# Xevion

Agente di coding autonomo da terminale che usa **modelli gratuiti**: in locale sul tuo computer (Ollama, LM Studio) oppure tramite i piani gratuiti dei provider cloud (OpenRouter, Groq, Google Gemini, Cerebras, Mistral). Se vuoi, anche i provider a pagamento.

Legge e modifica i file del progetto, esegue comandi e cerca nel codice, chiedendo conferma prima di ogni modifica e mostrandoti il diff.

## Installazione

Richiede Node.js 20 o superiore.

```bash
npm install -g https://github.com/The-Light10/xevion/archive/refs/heads/main.tar.gz
xevion
```

Se npm dà errore EACCES, installa nella tua cartella utente: `npm_config_prefix="$HOME/.local" npm install -g ...` e assicurati che `~/.local/bin` sia nel PATH.

Su npm (`npm install -g xevion`) c'è ancora la vecchia 0.1.1.

Al primo avvio un wizard ti fa scegliere provider, chiave (se serve) e modello, leggendo l'elenco reale dei modelli disponibili.

## Provider gratuiti

| Provider | Tipo | Chiave | Note |
|---|---|---|---|
| `ollama` | locale | no | Offline. Xevion può scaricare runtime e modello per te (`xevion setup`). |
| `lmstudio` | locale | no | Server locale di LM Studio su `127.0.0.1:1234`. |
| `openrouter` | cloud | gratuita | Modelli `:free` e il router `openrouter/free`. Limiti giornalieri. |
| `groq` | cloud | gratuita | Free tier molto veloce, limiti al minuto. |
| `gemini` | cloud | gratuita | Free tier di Google AI Studio. |
| `cerebras` | cloud | gratuita | Free tier con limiti giornalieri di token. |
| `mistral` | cloud | gratuita | Piano Experiment. |

A pagamento: `openai`, `anthropic`, e `custom` per qualsiasi endpoint compatibile con OpenAI (vLLM, llama.cpp, LiteLLM...).

I limiti dei piani gratuiti li decide il provider e possono cambiare. Quando un provider risponde "troppe richieste" (429), Xevion attende e riprova da solo.

## Uso

```bash
xevion                            # sessione interattiva
xevion "spiega questo progetto"   # sessione che parte con un messaggio
xevion run "aggiungi i test"      # task singolo, non interattivo
xevion -c                         # riprende l'ultima sessione di questa cartella
xevion connect                    # cambia provider/modello
xevion providers                  # elenca i provider
xevion models --free              # modelli gratuiti del provider corrente
xevion models -p openrouter --free
xevion auth login openrouter      # salva una chiave
xevion setup                      # installa/ripara Ollama e il modello locale
```

Opzioni principali: `-p/--provider`, `-m/--model`, `--base-url`, `--api-key-env`, `-s/--session`, `-c/--continue`, `--fallback`, `--ascii`, `-y/--yes`.

Comandi in sessione: `/connect`, `/models [free|filtro]`, `/model <numero o nome>`, `/providers`, `/new`, `/sessions`, `/cost`, `/undo`, `/compact`, `/export`, `/help`, `/quit`.

**Ctrl+C** interrompe la risposta in corso senza chiudere la sessione; a prompt vuoto esce.

## Chiavi API

L'ordine di ricerca è:

1. la variabile d'ambiente del provider (`OPENROUTER_API_KEY`, `GROQ_API_KEY`, `GEMINI_API_KEY`, `CEREBRAS_API_KEY`, `MISTRAL_API_KEY`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`), oppure quella indicata da `apiKeyEnv`;
2. il file `auth.json` creato da `xevion auth login` o dal wizard, separato dalla configurazione e con permessi `600` (leggibile solo dal tuo utente).

La configurazione (`xevion.json`) non contiene mai chiavi. Le chiavi vengono oscurate nei log e nei messaggi inviati al modello.

## Modelli senza tool calling

Molti modelli gratuiti non supportano le chiamate di funzione native. Quando il provider le rifiuta, Xevion passa da solo a un protocollo testuale (blocchi `xevion-tool` con JSON) e continua il lavoro. Puoi forzarlo con `--fallback`.

## Configurazione

- Globale: `~/.config/xevion/xevion.json` (Linux), `~/Library/Application Support/xevion/xevion.json` (macOS), `%APPDATA%\xevion\xevion.json` (Windows).
- Di progetto: `xevion.json` nella root del repository (sovrascrive la globale).
- Istruzioni del progetto: `AGENTS.md` nella root.

```json
{
  "provider": "openrouter",
  "model": "openrouter/free",
  "maxSteps": 40,
  "defaultPermission": "ask",
  "rules": [{ "tool": "bash", "commandPattern": "^npm test", "decision": "allow" }]
}
```

## Sicurezza

- Comandi e modifiche ai file chiedono conferma per default, con anteprima del diff. Rispondi `a` per consentire quel tool per il resto della sessione.
- I percorsi sono limitati alla root del progetto salvo esplicita autorizzazione.
- Contenuto di file, output di comandi e pagine web sono trattati come dati non fidati.
- Nessuna telemetria: la rete viene usata solo verso il provider scelto o per i download che approvi.

## Sviluppo

```bash
npm ci
npm run typecheck
npm test
npm run build
```

La CI copre Ubuntu, macOS e Windows con Node 20 e 22.

## Licenza

MIT
