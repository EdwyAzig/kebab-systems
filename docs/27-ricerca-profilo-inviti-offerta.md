# Profilo, inviti e offerta commerciale

Ricerca e decisioni applicate il 2 dicembre 2026. La conversazione condivisa dall’utente è stata letta nel browser; i nomi commerciali suggeriti in quella chat non vengono adottati. Le soglie dei programmi esteri citati sotto non diventano le nostre condizioni.

## Cosa serve prima di vendere

Il progetto permette una presentazione e la proposta di un pilota assistito. Non è ancora un servizio pubblico pronto ad accettare indistintamente locali e denaro. Le priorità sono:

1. **Accessi e locali reali.** Onboarding del gestore, verifica della sede, ruoli proprietario/cucina/piattaforma e sessioni cliente. Testare l’isolamento tra due locali e su due dispositivi. La demo usa un’identità condivisa.
2. **Abbonamenti e incassi.** Contratto economico completo, checkout del gestionale, fatturazione, webhook autenticati, rinnovi, insoluti, rimborsi e disdette. L’incasso degli ordini del ristorante è un’integrazione distinta dal canone del software. Le preferenze di pagamento non attivano i fornitori.
3. **Operatività del pilota.** Prova in un turno reale con connessione intermittente, ordine arrivato durante una disconnessione, riconciliazione dopo riavvio, annullamenti e recupero dei dati. Backup con prova di ripristino, monitoraggio e recapito di assistenza.
4. **Offerta definita.** L’utente indica 30 €/mese + 50 € di creazione sito e 50 €/mese + 100 € di creazione sito. Restano da specificare differenze funzionali, IVA, dominio, hosting, inserimento del menù, assistenza, tempi di pagamento e condizioni della prova. Queste cifre sostituiscono il vecchio riferimento di 250 € di avvio. Il sito raccoglie interesse, senza accettazione economica.
5. **Account comune e premi reali.** Identità verificata tra domini, regole di attribuzione, pagamenti qualificanti, verifica contro auto-segnalazioni tramite titolare/sede fiscale, eventuali contestazioni e revoca dopo rimborso. Il locale che serve il pasto deve avere accordo e rendicontazione del rimborso da parte della piattaforma. Non basta generare un codice.
6. **Materiali per l’attivazione.** Informativa, ruoli nel trattamento dei dati, conservazione, termini, responsabilità sugli allergeni e condizioni della campagna da definire con i professionisti appropriati prima dell’apertura al pubblico. Questa ricerca non costituisce una qualificazione legale della promozione.

Prima proposta consigliata: mostrare al gestore il percorso cliente → cucina → ritiro, personalizzare un catalogo sintetico con il suo modo di lavorare e concordare un pilota assistito. Tre locali in un turno osservato danno informazioni più utili di altre funzioni non ancora provate.

## Riferimenti e scelte di prodotto

- [Square, programma referral esercenti](https://squareup.com/help/us/en/article/5209-square-s-referral-program): distingue registrazione, primo pagamento e completamento. Applichiamo stati leggibili e requisito ancora mancante.
- [Square, condizioni referral commerciali](https://squareup.com/us/en/legal/general/referral-program): tratta auto-segnalazioni, duplicati e abusi. Applichiamo sede normalizzata, riserva dell’attribuzione e un solo premio; verifica fiscale e revoche restano lavoro di produzione.
- [Toast Advocates](https://pos.toasttab.com/news/toast-launches-toast-advocates): area personale per avanzamento e ricompense, subordinate all’attivazione del locale. Applichiamo una sezione Inviti nel profilo.
- [Lightspeed Australia, referral](https://www.lightspeedhq.com/au/referral-program/): comunica anche approvazione/rifiuto. Applichiamo esito motivato e attesa prima di riproporre una sede.
- [myPOS, requisiti della ricompensa](https://help.mypos.com/hc/en-001/articles/6882880443805-What-are-the-referral-commissions-for-participating-in-the-Program): verifica eventi commerciali successivi alla registrazione. Da qui la separazione fra richiesta, attivazione e mensilità pagate.
- [Square, account cliente](https://squareup.com/help/us/en/article/7802-customer-accounts-for-square-online): storico, riordino e informazioni personali. Il nuovo profilo mette i compiti prima del modulo preferenze.
- [Toast Local, account e ristoranti](https://support.toasttab.com/en/article/Get-Started-With-Local-by-Toast): storico e locali consultabili dal cliente. Manteniamo il nome del locale visibile; l’account comune reale resta CRM-002.
- [Toast Local, premi](https://support.toasttab.com/en/article/Local-by-Toast-FAQ): distingue programmi dei locali e promozioni di piattaforma. Il portafoglio indica la provenienza del buono e dove si usa.
- [Lightspeed, struttura combo](https://k-series-support.lightspeedhq.com/hc/en-us/articles/1260804656529-About-combos) e [creazione combo](https://k-series-support.lightspeedhq.com/hc/en-us/articles/1260804656569-Creating-combos): prodotti esistenti, gruppi di scelte, prezzo e maggiorazioni distinti. Applichiamo quattro passaggi e un riepilogo prima della bozza.
- [Toast, modificatori da articoli](https://support.toasttab.com/en/article/Creating-Modifiers-from-Items?lang=en_US): esplicita collegamenti e disponibilità. Conserviamo D24/D25: ricetta copiata e indipendente; disponibilità delle bevande risolta dal catalogo comune.
- [Toast, opzioni obbligatorie e facoltative](https://support.toasttab.com/en/article/Required-Optional-Modifiers): rende espliciti vincoli e visibilità. La creazione menù indica una scelta obbligatoria per sezione inclusa.

## Perimetro consegnato

Profilo diviso in Panoramica, Ordini, Preferiti, Punti e buoni, Inviti e Preferenze. Popup invito dopo una permanenza sul menù, solo a programma e profili attivi, senza carrello o altri dialoghi; chiusura ricordata sul dispositivo. Il browser memorizza solo questa preferenza di visualizzazione, non un’identità reale.

L’invito registra nome, città e indirizzo con civico; genera un link opaco alla presentazione commerciale separata. Il registro mostra solo sede e avanzamento, senza referente, contatti o evidenze di pagamento. Duplicati controllati nel contesto della piattaforma, anche se cambia il nome della stessa sede; massimo cinque segnalazioni aperte; attesa di 90 giorni dopo esito negativo. Le condizioni sono fotografate alla creazione, per non cambiare un invito già registrato modificando le impostazioni del locale.

La presentazione commerciale è un frontend autonomo in `platform-site`, su porta distinta dal ristorante. Il modulo salva un interesse attribuito all’invito, non invia email e non acquista abbonamenti. La demo usa lo stesso archivio applicativo attraverso un proxy locale. Nessun nuovo motore ristorante o catalogo duplicato.

Verifiche manuali ed emissioni del buono sono disponibili solo in demo. L’evidenza di prova non può qualificare due sedi; un identificatore deterministico del premio evita doppie emissioni dopo concorrenza o interruzione. In produzione queste operazioni richiedono eventi di fatturazione verificati: la via manuale dimostrativa è bloccata. Il programma reale tra locali, gli abbonamenti e il rimborso dei pasti rimangono MKT-002/PAY-001, non conclusi da questa UI.
