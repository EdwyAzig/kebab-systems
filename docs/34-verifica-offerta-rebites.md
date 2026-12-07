# Piani e richiesta di prova REBITES — 4 dicembre 2026

Intervento nel progetto Reflaxel originale, senza commit, push o pubblicazione. Decisione D43.

## Risultato

Lil Bites: 30 €/mese, 50 € di attivazione una tantum. La scheda elenca sito con nome e menù, asporto e ritiro, comande e stato ordine, gestione del catalogo. ReBites: 50 €/mese, 100 € di attivazione una tantum. Comprende quanto indicato per Lil Bites e mostra servizio al tavolo e QR esclusivamente come In arrivo. La demo attuale resta dedicata all’asporto. Nessun acquisto o incasso viene introdotto.

La CTA Voglio provarlo nel mio locale affianca la demo e raggiunge un modulo dedicato nella stessa pagina. Le CTA delle schede selezionano il piano. Campi: locale, nome, email, telefono facoltativo, nota facoltativa e consenso di contatto. Non è promessa una prova gratuita di durata prestabilita.

## Invio

Il modulo usa submitContact e il trasporto Reflaxel esistente: Netlify Forms o endpoint opzionale. Identificazione tramite source=rebites-trial, program=REBITES, nome del piano e messaggio dedicato. Le condizioni future della sala sono conservate nel messaggio. In sviluppo i dati restano nell’archivio locale e questo è dichiarato prima e dopo l’invio; nessuna conferma pubblica senza risposta positiva del server.

## Verifiche

- TypeScript dei componenti REBITES superato. Test delle cifre, dei piani futuri e del payload, compresa codifica Netlify e gestione del fallimento remoto, superati con trasporto simulato; nessun invio esterno.
- Nuovi testi presenti in italiano, inglese e romeno; nessuna nuova chiave duplicata o testo REBITES mancante. Il controllo generale trova ancora 166 testi Studio preesistenti non tradotti e tre frammenti JSX Studio, non modificati da questo intervento.
- Browser sul progetto originale: quattro formati (320, 390, 768, 1440 px), larghezza scrollata confrontata con clientWidth, nessuna eccedenza finale; radio senza ritagli. Corretti selettori e testata a 320 px.
- Entrambe le CTA dei piani precompilano il modulo. Email non valida e consenso mancante bloccano l’invio; successo locale osservato e distinto da un invio pubblico, focus sull’esito e nuova richiesta funzionanti. Dati di prova sintetici, con indirizzo riservato example.invalid, salvati soltanto nell’anteprima.
- Inglese e romeno osservati nel browser; ripristinata la lingua italiana. Nessun errore console nel percorso controllato.
- Build Vite e controllo dei metadati statici riusciti; rifiniture CSS validate e osservate nel browser. Nessun test di consegna di un’email reale né prova su telefono fisico dichiarato.

Il precedente intervento sul banner resta descritto in docs/33-verifica-asporto-banner.md e non viene pubblicato da questo lavoro.
