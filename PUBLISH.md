# Pubblicazione di Xevion

## Stato attuale

- Repo pubblico: https://github.com/The-Light10/xevion
- Release: https://github.com/The-Light10/xevion/releases/tag/v0.1.3
- Nome npm: `xevion` (account npm `the_ligh10`, indipendente dal nome GitHub).
- Canale di distribuzione: **solo npm** (`npm install -g xevion`).
- Runtime locale: il `postinstall` scarica Ollama (~180 MB) sulle installazioni globali; il modello viene scaricato al primo avvio con conferma.
- CI: Ubuntu, macOS, Windows × Node 20/22 (`.github/workflows/ci.yml`).
- Nessuna telemetria: la rete resta solo verso il provider scelto o download espliciti.

## Runtime locale automatico

- `src/postinstall.ts` viene eseguito da `npm install -g xevion`. Se `npm_config_global` non è `true`, non fa nulla (quindi `npm ci` in sviluppo non scarica il runtime).
- Il runtime ufficiale viene salvato in `~/Library/Caches/xevion/runtime/ollama` su macOS (o nella cache XDG/LocalAppData sulle altre piattaforme).
- Al primo `xevion`, `src/cli/setup.ts` avvia il runtime e, se manca, propone il download del modello.
- `xevion setup` ripete l'operazione in modo esplicito. `--yes` accetta i download senza prompt.
- Per saltare il download durante l'installazione: `XEVION_SKIP_RUNTIME=1 npm install -g xevion`.
- Con npm 12 i lifecycle script sono bloccati di default: se il `postinstall` viene saltato, il runtime viene scaricato al primo avvio.
- Se Ollama è già installato (PATH o app macOS), Xevion lo rileva e non scarica nulla.

## 1. Controlli locali

```bash
cd xevion
npm ci
npm run typecheck
npm test
npm run build
npm pack --dry-run
```

La cartella `dist/` è committata: serve per installare il pacchetto da git e per la provenance.

## 2. Token npm

Il token attuale è **stage-only** (granular access token, package `xevion`). Il workflow usa
`npm stage publish`; l'approvazione richiede la 2FA dell'account.

Salva il token come secret:

```bash
gh secret set NPM_TOKEN -R The-Light10/xevion
```

## 3. Pubblicazione

`.github/workflows/publish.yml` si attiva su una GitHub Release `published` (oppure con `workflow_dispatch`). Esegue typecheck, test, build e poi:

```bash
npm stage publish --access public --provenance
```

Lo staging richiede npm >= 11.15.0 e Node >= 22.14.0: il workflow installa npm@latest su Node 22. `--provenance` richiede il repository pubblico.

### Approvazione con 2FA

```bash
npx -y npm@latest stage list xevion
npx -y npm@latest stage approve <STAGE_ID>
```

In alternativa: npmjs.com → **Staged Packages** → **Approve**
(https://www.npmjs.com/settings/the_ligh10/staged-packages).

### Via locale (alternativa)

```bash
npm login
npm stage publish --access public
npm stage approve <STAGE_ID>
```

`prepublishOnly` esegue comunque typecheck, test e build prima del publish.

## 4. Verifica finale

```bash
npm view xevion version
npm install -g xevion
xevion --version
xevion setup
```

`xevion setup` verifica runtime e modello. Per un test completo del percorso automatico, su una macchina senza Ollama:

```bash
XEVION_SKIP_RUNTIME=1 npm install -g xevion
xevion setup --yes
```

## Aggiornamenti futuri

1. Aggiorna `version` in `package.json` e `package-lock.json` con `npm version X.Y.Z --no-git-tag-version`.
2. Esegui `npm run build` per aggiornare la `dist/` committata.
3. Commit e push.
4. Nuova Release con tag `vX.Y.Z` → staging automatico; poi approva da npmjs.com.

Il workflow CI continua a girare su ogni push e pull request, indipendentemente dal publish.
