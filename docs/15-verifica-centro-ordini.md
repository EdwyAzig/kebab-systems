# Collaudo del centro ordini cliente

Attività: DES-004. Data: 28 novembre 2026. Tema chiaro e arancione esistenti.

## Ambito verificato

- Pagina «I miei ordini» (In corso / Storico) al posto del doppio popup
- Dettaglio con numero di ritiro giornaliero `#001…`, codice interno conservato
- Widget di tracking sul menù, senza interferire con il carrello
- Ordina di nuovo con controllo prezzi/disponibilità
- Consenso e suono una sola volta al passaggio Pronto
- Orario di ritiro aggiornabile dalla cucina
- Pagamento indipendente dalla preparazione
- Persistenza ordini via D1 nello spazio demo (senza registrazione cliente dedicata)
- Stati: caricamento, vuoto, annullato, ritardo stima, banner connessione

## Controlli automatici

- `npm run typecheck` in `webapp`: riuscito
- `npm test` in `webapp`: 81 test riusciti (inclusi `order-centre`)
- `npm run verifica` alla radice del piano: riuscito (34 attività)

## Controlli funzionali in browser (smoke 28 novembre 2026)

1. Navigazione «I miei ordini» apre la pagina (non un modal) con tab In corso / Storico.
2. Ordine pronto: callout, badge verde, CTA «Segui il tuo ordine».
3. Dettaglio: «Il tuo ordine è pronto!», numero di ritiro in evidenza, timeline, stima, locale.
4. Widget sul menù: «Il tuo ordine ti aspetta» con chevron verso il dettaglio.
5. Backfill: ordini demo precedenti a D26 ricevono un `pickupNumber` giornaliero alla lettura.
6. Percorso cucina (orario, pagamento, riordino, suono, viewport 360–1440) da ripetere nel collaudo completo QA-001.

## Fuori perimetro (solo predisposti)

QR al banco, ricevuta digitale, push, recensioni, punti fedeltà: tipi in `webapp/lib/order-extensions.ts`, non esposti in UI.
