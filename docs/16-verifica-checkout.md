# Verifica DES-005 — Checkout dedicato (D27)

Data: 28 novembre 2026.

## Risultato

Il percorso «Vai al riepilogo» apre la pagina `customerPage: 'checkout'` (non più un popup). Tema chiaro e arancione invariati.

## Controlli eseguiti

| Controllo | Esito |
| --- | --- |
| TypeScript (`npm run typecheck`) | OK |
| Test automatici (`npm test`, 87) inclusa `pickup-slots.test.mts` | OK |
| Pagina checkout due colonne + riepilogo sticky (CSS) | Implementata |
| Barra mobile totale/conferma sticky con safe-area | Implementata |
| PickupSelector ASAP / griglia ISO senza select nativo | Collegato |
| Gestione: toggle ritiro programmato, orari servizio, durata fascia, capacità | UI in «Il locale» |
| sessionStorage carrello; localStorage nome opzionale; note ordine | Implementati |
| Dopo conferma → tracking con hero «Ordine confermato!» | Implementato |
| Carrello svuotato solo dopo creazione ordine riuscita | Implementato |

## File principali

- `webapp/app/checkout-page.tsx`
- `webapp/app/checkout.css`
- `webapp/app/pickup-selector.tsx`
- `webapp/app/cart-contents.tsx`
- `webapp/lib/cart-storage.ts`
- `webapp/lib/pickup-slots.ts`
- `webapp/app/studio.tsx`
- `webapp/app/order-tracking.tsx`
- `webapp/tests/pickup-slots.test.mts`

## Fuori perimetro (confermato)

- Pagamenti online / Apple Pay / Google Pay
- Orari settimanali e eccezioni (DEV-009)
- Prenotazione atomica delle fasce
