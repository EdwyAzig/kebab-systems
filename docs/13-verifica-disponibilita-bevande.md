# Disponibilità delle bevande — 28 novembre 2026

Attività CAT-005, anteprima locale esistente. Caso segnalato: Ayran su No nella scheda bevanda, ma ancora offerto nel menù kebab.

## Riproduzione e verifica nel browser

- Stato iniziale osservato: Ayran disattivato, scheda Da aggiungere e Salva modifiche non attivo. La scelta dell'utente era già persistente.
- Nel cliente, la ricerca ayran non trovava il prodotto singolo; nel configuratore del Menù Kebap compariva ancora il radio Ayran.
- Dopo la correzione: zero scelte Ayran nel menù, con le altre 18 famiglie di bevande ancora disponibili.
- Dopo ricarica completa: ricerca Ayran senza risultati; Menù Kebap → Abbinamenti ancora senza Ayran.
- La preferenza salvata dell'utente non è stata modificata. Nessun ordine inviato e nessun pagamento.

## Controlli automatici

67 test riusciti, TypeScript senza errori e build Vinext riuscita con le dipendenze locali esistenti. I cinque nuovi test verificano:

1. Bevanda disattivata nascosta come prodotto e abbinamento, rifiutata dal preventivo anche in un vecchio carrello, senza mutare il catalogo.
2. Formato 33 cl disattivato e formato 50 cl ancora disponibile, con supplementi corretti.
3. Riattivazione della bevanda che conserva No e prezzi specifici di ciascun prodotto.
4. Menù obbligatorio non ordinabile quando tutte le bevande sono spente; prodotto singolo ancora ordinabile senza bevanda.
5. Bevande personalizzate e alias dell'acqua rispettati.

La libreria Gestione → Tutti i prodotti continua a mostrare le schede disattivate per consentire la riattivazione. La modifica riguarda l'offerta al cliente e il controllo server, non elimina prodotti o configurazioni. `npm run verifica` controlla la coerenza del piano. Nessuna pubblicazione online.
