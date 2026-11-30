# Creazione menù — 28 novembre 2026

Attività CAT-006. Verifica sull'anteprima locale esistente, senza pubblicazione online.

## Percorsi verificati

- Gestione → Aggiungi menù: ricerca pollo, scelta Pizza di Pollo anche con prodotto singolo disattivato. Originale non modificato.
- Abbinamenti: selezionate solo Fanta lattina 33 cl e bottiglia 50 cl, nessun contorno. Differenza bottiglia proposta di 50 centesimi. Prezzo completo impostato a 900 centesimi.
- Foto: scelta bottiglia Fanta indipendente dal formato preselezionato della ricetta; salvataggio e ricarica completa conservano scheda, foto e opzioni.
- Cliente: scheda fotografica con bottiglia, configuratore iniziale con lattina inclusa; solo Fanta tra le bevande consentite. Bottiglia a +50 centesimi e totale 950 centesimi, confermato nel carrello. Nessun ordine inviato.
- Editor Foto: cambiata la composizione a Fanta lattina, anteprima aggiornata, applicazione e salvataggio riusciti.
- Menù Kebap esistente: Ayran assente da Foto, navigazione per tipo, Dettagli e ricerca. Le altre 28 opzioni di formato restano disponibili; nessuna preferenza bevanda dell'utente modificata.
- Bevanda Fanta singola: supplemento bottiglia 0,50 €, totale 3,00 € rispetto al suo prezzo base salvato di 2,50 €. Nei menù esistenti, opzioni incluse a zero e differenze da 0,50 €, senza riaddebitare il prezzo della bevanda.
- Nuovo creatore verificato a 1440×900, 768×1024, 390×844 e 360×740: nessun overflow orizzontale del dialogo, azioni raggiungibili e foto contenute. Editor formati verificato a 360 px.
- Rimossa la riga dal carrello e disattivata la voce sintetica Menù prova · Pollo e Fanta. La scheda di collaudo rimane recuperabile nella libreria generale; non è offerta al cliente. Nessun pagamento.

## Verifiche automatiche

76 test riusciti; TypeScript senza errori e build Vinext completata. Otto nuovi test coprono creazione indipendente e persistenza, calcolo server e rifiuto delle bevande estranee, filtro globale e No locali, foto senza effetti sul carrello, confezioni patatine, prodotto e bevanda personalizzati con foto propria, importi e metadati non validi, supplementi espliciti del gestore. La verifica del piano usa `npm run verifica`.

La composizione usa gli asset già presenti e i caricamenti autorizzati del locale. La nuova voce copia la ricetta e non si sincronizza automaticamente con modifiche successive al prodotto originale. Il calcolo degli ordini e la verifica degli accessi restano sul servizio esistente.
