# Verifica UX del gestionale
Data: 1 dicembre 2026. DES-009. Ricerca e motivazioni in [ricerca UX](23-ricerca-ux-gestione.md).

## Navigazione e formati
Controllate tredici destinazioni a 360, 390, 768 e 1440 px: Panoramica, Dati del locale, Orari e chiusure, Ordini e ritiro, Pagamenti, Cucina, Altri strumenti, Promozioni, Fedeltà, Profili cliente, Invita un locale, Il mio menù e Ordini. Cinque pulsanti primari in ciascuna verifica. Dopo la correzione della barra demo a 360 px, tutte le 52 combinazioni sono prive di overflow orizzontale della pagina.

Su telefono le sezioni interne sono raggiungibili dal selettore Sezione gestione, che mostra il valore corrente. Su computer e tablet sono pulsanti con stato corrente. La pagina e il passaggio della promozione appena aperti vengono portati in vista. Verificate visivamente panoramica, impostazioni, pagamenti, promozione, cucina e confronto. La barra di bozza mantiene spazio riservato a fine pagina.

Controlli operativi e Banco rapido raggiungibili da Altri strumenti: DA FARE e lista delle attività presenti. Ricerca Torino resta disponibile negli strumenti e dal menù. Nessuna voce aggiunta per tavoli, dispositivi QR o consegne.

## Salvataggio e dati isolati
Il server principale della demo usa 127.0.0.1:5173. Le prove persistenti usano esclusivamente localhost:5174 con KEBAB_BUSINESS_QA=1, database e cache separati e proprietario sintetico local-business-qa-2026-12-01.

Provati: nome vuoto → errore del server visibile nella barra; valori conservati; correzione del nome; cambio sezione con bozza ancora disponibile; salvataggio riuscito e barra rimossa; ricaricamento completo con nome ancora presente. Individuata e corretta l’assunzione errata che la risposta POST contenesse le impostazioni: dopo la conferma il client rilegge lo stato. Non sono state salvate modifiche di collaudo nel locale principale.

Creata una promozione temporanea, percorsi i tre passaggi, selezionato un prodotto con ricerca: il riepilogo riflette la selezione. Passaggio a Fedeltà con bozza ancora disponibile; Annulla modifiche rimuove la promozione temporanea. Spegnimento del programma punti nasconde i campi; annullamento ripristina il programma.

## Pagamenti, orari e tastiera
Tredici fornitori consultabili. Ricerca Satispay restituisce i due servizi pertinenti; ricerca Apple Pay restituisce un metodo. Selezionati tre servizi nel confronto: il quarto è disabilitato. Il dialogo porta il focus su Chiudi finestra, Tab resta dentro il dialogo, Escape chiude e ripristina il focus su Confronta servizi. Nessun overflow del dialogo a 360 px.

Modificata l’apertura del lunedì con la tastiera. Copia lunedì su mar–ven aggiorna martedì e venerdì e conserva il sabato; annullamento ripristina la bozza. Nel collaudo il riempimento sintetico del campo time non produceva l’evento di conferma; la modifica tramite tastiera ha verificato l’interazione effettiva.

## Controlli tecnici
TypeScript senza errori; 98 test esistenti di regole superati. Build Vinext completata. Verifica del piano e controllo diff eseguiti alla chiusura dell’attività. Le regole economiche e l’isolamento server non sono stati modificati; il collaudo API di BIZ-001 resta documentato separatamente.

## Limiti
La revisione riguarda UI e UX della demo. Servizi online da collegare; identità centrale tra domini e referral su abbonamenti reali restano attività distinte. La ricerca è documentale, non una prova d’uso di account commerciali. Non è stato svolto uno studio con gestori esterni né un audit completo WCAG.
