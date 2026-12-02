# Verifica del gestionale azienda

Data: 1 dicembre 2026. Attività BIZ-001. Decisione D31.

## Perimetro richiesto

- Identità, logo, immagine del locale, contatti, dati aziendali e calendario in Impostazioni azienda.
- Pagamenti, promozioni, profilo cliente, preferiti, punti e referral della demo; panoramica da ordini reali dello spazio demo.
- Confezionamento facoltativo, disattivato inizialmente e verificato sul server.
- Controlli operativi e Banco rapido: soltanto pagine DA FARE con elenco delle attività.
- Tavoli con QR, dispositivi e consegne rinviati; nessun nuovo nome commerciale.

## Pagamenti: scelta e differenze

La ricerca in `webapp/data/payment-research.json` contiene 13 fornitori e 17 metodi, con fonti primarie e data di verifica. I fornitori sono Stripe, Mollie, PayPal Checkout, Satispay Business diretto, Nexi XPay, SumUp Online, myPOS Checkout, Revolut Merchant, Viva.com Smart Checkout, Fabrick Payment Gateway, Adyen, Amazon Pay e Scalapay, quest'ultimo soggetto all'idoneità dell'attività. Shopify Payments è escluso perché non è un gateway indipendente per questa applicazione.

Le schede distinguono utilizzo consigliato, differenze, percentuale e quota fissa, canoni, requisiti e limitazioni. Confronto fino a tre fornitori, ricerca, schede di dettaglio e selezione dei metodi compatibili con le preferenze del locale. Salvare una preferenza non attiva alcun conto. Non ci sono chiavi nei dati del cliente né pagamenti online simulati presentati come integrazioni.

## Verifiche automatiche

- TypeScript e compilazione Vinext completati.
- Snapshot e registro delle migrazioni coerenti: Drizzle non rileva modifiche di schema pendenti. Corretto anche il riconoscimento del target della giunzione nello script PowerShell di avvio, verificando la funzione senza riavviare la demo in uso.
- 98 test di regole superati, inclusi nove casi del nuovo gestionale.
- Calendario: turni, pause, fine turno, eccezioni e fasce oltre il vecchio orario semplice; ASAP respinto quando il calendario attivo è chiuso.
- Promozioni: centesimi interi, prodotti inclusi, minimo, date, primo ordine e limite; sconto mai superiore ai prodotti idonei.
- Punti: solo ritiro e pagamento, regole fotografate nell'ordine, scadenze e consumo dei punti prossimi alla scadenza.
- Confezionamento: facoltativo, impossibilità di segnare pronto con controlli incompleti, indici non validi respinti.
- Contrasto dei pulsanti anche scegliendo un colore del marchio molto chiaro.

Il test preesistente delle fotografie attendeva ancora asset JPG/PNG anteriori alla conversione WebP. È stato aggiornato ai file effettivi, compreso `sandwich_2.webp`, senza cambiare la logica fotografica.

## Collaudo delle API

Lo script `webapp/scripts/test-business-api.mjs` scrive esclusivamente nell'istanza locale dedicata sulla porta 5174 e verifica prima l'identità dello spazio `local-business-qa-2026-12-01`. Non viene eseguito dal normale comando `npm test`.

Il profilo locale `KEBAB_BUSINESS_QA=1` usa cache e persistenza dedicate in `.sites-runtime/business-qa-state`. Per prepararlo, applicare le migrazioni 0000 e 0001 con Wrangler usando quel percorso in `--persist-to`, quindi avviare Vite su `localhost:5174` con il profilo attivo. Eseguire `node --experimental-strip-types scripts/test-business-api.mjs`. Lo spazio di prova deve essere vuoto o ripristinato; lo script usa soltanto dati sintetici.

Casi: impostazioni rilette dopo salvataggio; logo e immagine conservati in R2; accesso alla foto negato dall'altro spazio; profilo associato all'identità server e non al customerId inviato; totale manipolato rifiutato; conferma ripetuta idempotente; cambio di versione respinto; limite promozione; checklist completa; punti maturati dopo pagamento e ritiro; riscatto concorrente senza doppio premio; buono non riutilizzabile, restituito su rifiuto e bloccato dopo rimborso dei punti; preferiti persistenti; auto-segnalazioni e duplicati referral respinti; soglia di mensilità e premio unico; chiusura straordinaria, origine della richiesta e contesto del locale.

Esito finale: otto gruppi di accettazione delle API superati con cache e database fisicamente separati. La prima prova con due runtime sullo stesso file D1 aveva prodotto un errore intermittente del runtime: l'istanza di collaudo è stata quindi isolata anche nella persistenza e l'intero percorso è stato ripetuto con esito positivo.

## Interfaccia

Controllate le sezioni della sidebar a 360, 390, 768 e 1440 px, il confronto e i 17 metodi, identità e calendario, profilo cliente, pagine DA FARE e opzione del confezionamento. La sidebar mobile scorre nel proprio spazio; la colonna principale non conserva l'offset della precedente sidebar fissa. Il footer non introduce scorrimento orizzontale sul tablet.

Esito: 24 verifiche di sezione/larghezza senza overflow, entrambe le pagine DA FARE con elenco visibile, profilo leggibile a 390 px, nessun errore nella console della pagina verificata. La demo principale è lasciata accesa; l'istanza di collaudo viene chiusa.

## Limiti mantenuti espliciti

La demo locale usa D1/R2; la demo Netlify rimane separata. Il profilo è associato all'identità disponibile nel runtime e nella demo è condiviso. Accesso personale centrale tra domini e locali distinti (CRM-002), verifica automatica di abbonamenti reali e finanziamento dei premi tra locali (MKT-002), pagamenti di test e produzione (PAY-001/PAY-002 e relativi prerequisiti) non sono segnati conclusi.

Il listino dei pagamenti è informativo e non sostituisce le condizioni del singolo conto. Nessun servizio finanziario è stato aperto o collegato e nessun messaggio è stato inviato ai ristoratori. Il pannello non sostituisce il registratore fiscale. Nessuna pubblicazione effettuata: risultato verificato in locale.
