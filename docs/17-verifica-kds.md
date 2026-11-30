# Verifica KDS — La cucina (D28)

Data: 28 novembre 2026.

## Risultato

La vista cucina è una board operativa a colonne con comande professionali, timer, modalità fullscreen e riepilogo produzione. Tema chiaro del contenuto e sidebar scura invariati.

## Controlli eseguiti

| Controllo | Esito |
| --- | --- |
| TypeScript (`npm run typecheck`) | OK |
| Test automatici (`npm test`, 93) inclusa `kitchen.test.mts` | OK |
| Board Nuovi / Preparazione / Pronti | Implementata |
| Programmati + Storico | Implementati |
| Timer ok / urgente / ritardo + priorità | Implementati |
| Personalizzazioni strutturate + note | Implementate |
| Progresso prodotti (`action: prep`) | Implementato |
| Fullscreen KDS (Esc per uscire) | Implementato |
| Riparazione numeri ritiro duplicati | Implementata in `listOrders` |
| Totale economico spostato in Gestione | Implementato |

## File principali

- `webapp/app/kitchen-board.tsx`
- `webapp/app/kitchen-ticket.tsx`
- `webapp/app/kitchen.css`
- `webapp/lib/kitchen.ts`
- `webapp/lib/store.ts`
- `webapp/lib/domain.ts`
- `webapp/tests/kitchen.test.mts`

## Fuori perimetro (confermato)

- Stampa automatica comande
- Schermo pubblico numeri
- Postazioni kebab/pizza/fritti separate
- Sequenza atomica DB dedicata (mitigazione race + repair al list)
