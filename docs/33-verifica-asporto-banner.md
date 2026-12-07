# Asporto e banner dell’ordine — 4 dicembre 2026

Intervento locale, senza commit, push o pubblicazione. Priorità richiesta: verificare l’asporto prima di aggiungere ordini al tavolo, nuove schermate o modifiche commerciali.

## Correzione

Il banner selezionava il primo ordine attivo nell’elenco ricevuto. Ora segue l’ultima conferma effettuata dal cliente; in assenza di una conferma locale sceglie l’ordine attivo più recente per data, indipendentemente dall’ordine dell’array.

La ricevuta restituita dal checkout resta nello stato cliente anche se una lettura successiva non la contiene ancora. Quando il server restituisce una versione aggiornata viene usata quella; una lettura precedente non può riportare la conferma da Pronto a Ricevuto. Le letture iniziate prima della conferma o superate da una risposta più recente non sovrascrivono lo stato né l’identificativo dello spazio demo. Il rinnovo della demo elimina il riferimento alla conferma precedente.

Non cambiano autorizzazioni, calcolo dei prezzi, pagamenti, database o separazione degli spazi demo. La correzione della ricevuta conserva soltanto l’ultimo ordine confermato in questa istanza della pagina.

## Evidenze

- Sei nuovi test di regressione: elenco con #007 prima di #009, conferma con timestamp coincidenti, ordini conclusi, lettura senza la ricevuta, stato Pronto non regressivo e nuovo spazio demo. Tutti superati.
- Suite principale: 122 test superati, inclusi i sei nuovi casi.
- TypeScript senza emissione: superato.
- API reali della demo locale: creato l’ordine sintetico #009 e controllati totale calcolato sul catalogo, esclusione Senza cipolla, nota della riga e nota generale nella comanda. Conferma ripetuta idempotente; transizioni Ricevuto → In preparazione → Pronto; aggiornamento con versione precedente rifiutato; pagamento rimasto Non pagato. Altro visitatore isolato. Infine ripristinato soltanto lo spazio privato di collaudo.

Il comando ripetibile è `npm run test:pickup:api`, dalla cartella `webapp`, con server locale avviato. Lo script rifiuta domini esterni: non invia ordini a locali reali né al sito pubblico.

## Collaudo visivo completato

Nella successiva sessione del 4 dicembre il collegamento al browser è tornato disponibile. Eseguito il flusso dall’interfaccia locale: Kebap senza cipolla, nota Collaudo UI locale, checkout con nome sintetico e pagamento al ritiro simulato. Ricevuta #009; tornando al menù il banner mostrava subito #009, con il precedente #007 ancora attivo.

La cucina aperta in una seconda scheda ha ricevuto #009 con esclusione e nota corrette. Accetta e prepara e Segna pronto hanno aggiornato il banner della scheda cliente già aperta a Pronto al ritiro, ordine #009 senza ricarica. Aperto anche il dettaglio: Il tuo ordine è pronto, codice 009 e pagamento ancora Da pagare. Nessun errore console nelle due schede. L’ordine sintetico resta visibile per la revisione; nessun ripristino dello spazio demo dell’utente.

Questo completa il controllo visivo rimasto in sospeso. Due schede dello stesso browser condividono la sessione demo: non equivale a un collaudo su due dispositivi fisici o a una prova multiutente di un locale reale, che resta prevista prima del pilota. Nessun commit, push o pubblicazione.
