# Pubblicazione demo su Netlify

Data: 30 novembre 2026. Decisione D29.

Aggiornamento del 3 dicembre: l’indirizzo pubblico comunicato dall’utente è `https://rebites.netlify.app/demo`. Il sito Reflaxel lo configura in `VITE_REBITES_DEMO_URL` e lo apre a schermo intero da `/rebites/demo`, conservando gli inviti. La navigazione diretta mantiene la sessione `SameSite=Lax` anche nei browser che bloccano cookie incorporati tra siti diversi. La policy di framing ammette soltanto il sito stesso e le due origini HTTPS Reflaxel, senza rendere meno restrittivi i cookie.

## Cosa fa questa configurazione

La demo può essere distribuita su Netlify come applicazione Next.js, separata dal percorso locale Vinext/Cloudflare Workers.

| Aspetto | Netlify | Locale (Vinext) |
| --- | --- | --- |
| Build | `npm run build:netlify` (`next build`) | `npm run build` (Vinext/Workers) |
| Dati e ordini | Netlify Blobs | Cloudflare D1 |
| Foto caricate | Netlify Blobs | Cloudflare R2 |
| Identità | Demo pubblica condivisa, riconoscibile | Header Sites / loopback simulato |

Non è un servizio multi-locale di produzione: resta una demo con pagamento al ritiro simulato e selettore di viste nello stesso spazio.

## Collegare il repository

1. Su Netlify: Add new site → Import from Git → repository `kebab-systems`.
2. Netlify legge `netlify.toml` alla radice: base `webapp`, comando `npm run build:netlify`, publish `.next`.
3. In Build settings → **Runtime** scegli **Next.js** (oppure lascia che il plugin `@netlify/plugin-nextjs` nel toml lo attivi).
4. Publish directory: con base `webapp` il valore corretto è `.next`. Se la UI mostra `webapp/.next` come percorso risolto va bene; non impostare `webapp/.next` *oltre* a base `webapp` nel campo editabile (diventerebbe `webapp/webapp/.next`).
5. Node 22 è richiesto (`NODE_VERSION=22`).
6. Nel riepilogo del deploy deve comparire qualcosa come «Built using the Next.js Runtime». Senza runtime il deploy può risultare «Succeeded» ma il sito risponde 404.
7. Dopo il deploy, aprire l’URL: la demo si apre senza login ChatGPT, con badge DEMO invariato.

## Variabili

Impostate in `netlify.toml` (modificabili dalla UI Netlify se serve):

- `KEBAB_HOST=netlify`
- `KEBAB_DEMO_MODE=public`
- `KEBAB_PERSISTENCE=blobs`
- `KEBAB_DEMO_OWNER_ID` (opzionale) per isolare i dati di un deploy

Non inserire chiavi di clienti reali né credenziali di locali piloti.

## Limiti

- Tutti i visitatori del sito pubblico condividono lo stesso spazio demo, salvo `KEBAB_DEMO_OWNER_ID` dedicato.
- Netlify Blobs non sostituisce un database relazionale per isolation multi-locale (DEV-008).
- Il percorso Cloudflare/Sites resta valido per lo sviluppo locale con D1 e R2.
- Non collaudare pagamenti reali né attivare locali su questo host.

## Menù demo

Con Blobs vuoti (o con il catalogo starter completo ancora salvato) la demo scrive il menù Istanbul curato (~56 prodotti), non pide/tacos/grill. Dettaglio in `docs/21-demo-ordini-standard.md`. Per ripartire da zero si può cambiare `KEBAB_DEMO_OWNER_ID` o cancellare la chiave impostazioni nello store Blobs.

## Controlli consigliati dopo il deploy

1. Aprire Cliente: il menù deve assomigliare al localhost (senza pide/tacos/grill aperti). Aggiungere un prodotto e completare il checkout di prova.
2. In Cucina accettare e segnare pronto; verificare il numero di ritiro.
3. In Gestione salvare una modifica al nome del locale e ricaricare.
4. Controllare telefono e computer; confermare che «Modalità demo» / badge DEMO restano visibili.
