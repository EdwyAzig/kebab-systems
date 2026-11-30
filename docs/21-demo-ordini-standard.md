# Ordini e menù standard della demo kebabberia

Derivati dal D1 locale di Istanbul Kebab (6 comande reali: Kebap, Falafel, Menù Pizza Margherita, Pizza Kebap).

## Menù seed

La demo pubblica non usa il catalogo di partenza «tutto aperto» (pide, tacos, grill, calzone). All’avvio con impostazioni vuote (o con il menu starter completo su Netlify Blobs) viene scritto il menù curato di Istanbul: circa 56 prodotti, categorie in `webapp/data/demo-menu-enablement.json`, tramite `buildDemoSeedSettings()`.

## Contenuto seed ordini (`webapp/lib/demo-seed.ts`)

| Stato | Cliente | Contenuto tipico |
| --- | --- | --- |
| Da accettare | Marco | Kebap arrotolato, senza pomodoro, patatine dentro, Sprite |
| In preparazione | Sara | 2× Falafel + nota «tagliare a metà» |
| Pronto / da pagare | Luca | Menù Pizza Margherita (al banco) |
| Storico consegnato | Andrea | Kebap panino completo con Corona |
| Storico consegnato | Flavio | 2× Falafel + 2× Menù Pizza Margherita |
| Storico rifiutato | Giulia | Menù Pizza, motivo mozzarella esaurita |

I timestamp sono relativi all’apertura della demo, così timer e board cucina restano leggibili.

Il seed viene scritto solo se l’archivio ordini del proprietario è vuoto (D1 locale o Netlify Blobs).

## Foto WebP

Il proprietario sostituisce i file immagine in WebP. L’agente aggiorna solo i riferimenti di visualizzazione (stessi `photoId` / percorsi usati prima), senza cambiare i file.
