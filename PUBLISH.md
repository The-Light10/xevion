# Pubblicazione di Xevion

## Stato

- Repo: https://github.com/The-Light10/xevion
- Pacchetto npm: `xevion` (account npm `the_ligh10`).
- Sito: cartella `site/`, pubblicato su GitHub Pages da `.github/workflows/pages.yml`.
- CI: Ubuntu, macOS, Windows × Node 20/22 (`.github/workflows/ci.yml`).

## Runtime locale

- Nessun download durante `npm install`: il pacchetto non ha script di installazione.
- Con il provider `ollama`, al primo avvio `src/cli/setup.ts` cerca Ollama (PATH, app macOS o runtime gestito), lo avvia e, se mancano, propone di scaricare runtime (~180 MB) e modello. Serve sempre una conferma, salvo `--yes`.
- `xevion setup` ripete l'operazione in modo esplicito.
- Il runtime gestito viene salvato nella cache dell'utente (`~/.cache/xevion/runtime/ollama` su Linux).

## Rilascio di una nuova versione

```bash
npm version X.Y.Z --no-git-tag-version
rm -rf dist && npm run build       # dist/ è committata
npm run typecheck && npm test
npm pack --dry-run
git commit -am "release: vX.Y.Z" && git push
gh release create vX.Y.Z --title "Xevion vX.Y.Z" --generate-notes
```

La Release avvia `.github/workflows/publish.yml`, che pubblica su npm con provenance. Se la versione è già su npm il job la salta senza errore.

### Configurare il trusted publishing (una volta sola)

Il workflow usa il trusted publishing di npm (OIDC): niente token da salvare né da rinnovare.

1. npmjs.com → pacchetto `xevion` → **Settings** → **Trusted Publisher** → **GitHub Actions**.
2. Organization/user `The-Light10`, repository `xevion`, workflow `publish.yml`.
3. Salva. Il secret `NPM_TOKEN` non serve più e può essere rimosso.

### Pubblicazione manuale (alternativa)

```bash
npm login
npm publish --access public
```

`prepublishOnly` esegue typecheck, test e build prima del publish.

## Verifica

```bash
npm view xevion version
npm install -g xevion
xevion --version
```
