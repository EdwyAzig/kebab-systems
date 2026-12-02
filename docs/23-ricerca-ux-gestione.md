# Ricerca UX del gestionale e scelte applicate
Data: 1 dicembre 2026. Attività DES-009.

## Metodo e limiti
Ricerca documentale sulle guide ufficiali di Lightspeed Restaurant, Toast, Square, Deliverect e Shopify. Il confronto riguarda architettura delle informazioni, frequenza dei compiti, configurazione dei programmi, orari e salvataggio. Non sono stati aperti account commerciali né provati POS reali. Funzioni, percorsi e disponibilità possono dipendere da paese, piano e versione. Le guide Square statunitensi sono riferimenti di interazione, non prove di disponibilità commerciale in Italia.

La revisione parte dal lavoro del titolare: durante il servizio servono ordini e disponibilità; fuori dal servizio servono catalogo, offerte e configurazione. Il numero minimo di voci non è un obiettivo isolato: tutte le funzioni esistenti devono restare raggiungibili e riconoscibili.

## Evidenze e conseguenze progettuali

### 1. Raggruppare per lavoro e ambito
[Lightspeed: cambiamenti alla navigazione Back Office](https://k-series-support.lightspeedhq.com/hc/en-us/articles/36985562334363-About-Back-Office-navigation-changes) descrive una navigazione riorganizzata per Menu, Business, Payment, Customers, Operations e Hardware, con ricerca dei percorsi. La documentazione non giustifica un limite universale al numero di voci: sostiene raggruppamenti prevedibili e minore profondità.

[Square: personalizzazione dell’app Dashboard](https://squareup.com/help/us/en/article/5618-get-started-with-the-square-dashboard-app) consente di scegliere fino a quattro strumenti frequenti e lascia il resto sotto More. Il limite riguarda la sua app mobile.

Scelta per il progetto: cinque destinazioni primarie — Panoramica, Ordini, Il mio menù, Clienti, Impostazioni — al posto di undici. Clienti raccoglie promozioni, fedeltà, profili e inviti. Impostazioni raccoglie dati, orari, ordini e ritiro, pagamenti, cucina e strumenti. Ricerca Torino è raggiungibile anche dal menù. Le funzioni rinviate restano in Altri strumenti con DA FARE dentro la pagina.

### 2. Mostrare prima gli essenziali
[Lightspeed: configurazioni POS](https://k-series-support.lightspeedhq.com/hc/en-us/articles/1260804606610-Managing-and-understanding-POS-configurations) apre l’editor sulle impostazioni di base e rende raggiungibili pagamenti e altre configurazioni tramite navigazione interna.

Scelta: ogni area ha un contesto e una navigazione interna; sui telefoni un selettore esplicito permette di trovare anche le sezioni che prima erano fuori dallo schermo. Campi fedeltà e inviti compaiono quando il programma è abilitato. Limiti di importo, prodotti della promozione e utilizzi sono approfondimenti espandibili. Non vengono cancellate le configurazioni quando un programma viene spento.

### 3. Separare il servizio dalla configurazione
[Toast: Business Setup](https://support.toasttab.com/en/article/Completing-Your-Toast-Business-Setup-Tasks?lang=en_US) distingue l’avvio del locale dal lavoro quotidiano e propone attività ordinate anche per dipendenze. Non vengono trasferiti nel progetto requisiti fiscali statunitensi.

Scelta: la panoramica mette prima gli ordini attivi e lo stato del servizio, poi azioni verso menù, orari e offerte. I dati economici mantengono periodo, significato e limite degli ultimi cento ordini. Non viene introdotta una checklist di attivazione fittizia: mancano ancora collegamenti reali da verificare.

### 4. Riunire crescita e fidelizzazione
[Toast: Reward Builder e promozioni](https://support.toasttab.com/en/article/Toast-Loyalty-Reward-Builder-and-Promotions-Overview) presenta premi e promozioni nella stessa area Loyalty, separa le impostazioni del programma dal builder e rende visibili stato e riepilogo.

[Square: promozioni fedeltà](https://squareup.com/help/us/en/article/7794-get-started-with-square-loyalty-promotions) le colloca sotto Customers → Loyalty → Promotions, con condizioni, modelli e revisione dei dettagli.

Scelta: Clienti raccoglie le funzioni correlate senza mescolare i meccanismi. Il codice sconto resta distinto dai punti e dai premi referral. L’editor promozione ha tre passaggi: sconto, periodo, condizioni. Mostra un riepilogo e lascia l’attivazione esplicita. Elenco con codice, valore e stato; prodotti selezionabili con ricerca e caselle, senza richiedere Ctrl/clic multiplo. Il programma punti ha un’anteprima del rapporto spesa/punti/premio. I referral dichiarano verifica manuale e buoni di prova.

### 5. Mettere i metodi nel contesto dei pagamenti
[Square: opzioni di pagamento](https://api.squareup.com/help/us/en/article/7014-accept-payments) documenta Apple Pay e Google Pay nelle impostazioni Checkout; la pausa degli ordini è un comando separato.

Scelta: Pagamenti è dentro Impostazioni. La prima schermata gestisce ciò che funziona nella demo, il pagamento al ritiro. Servizi online mostra i tredici fornitori con ricerca, filtro delle preferenze e confronto fino a tre. Carte e wallet ha ricerca propria. Dettagli, requisiti e fonti restano consultabili; il confronto si apre in un dialogo accessibile senza allungare la pagina corrente. Nessun servizio selezionato viene presentato come collegato. Il comparatore multipiattaforma è un requisito di questo progetto: non è una funzione equivalente verificata nelle piattaforme campione.

### 6. Orari e chiusure come attività riconoscibile
[Deliverect: orari del locale](https://help.deliverect.com/en/articles/7978981-configure-opening-hours-for-a-location) distingue orari settimanali e chiusure speciali, consente più intervalli e copia su altri giorni.

Scelta: Orari e chiusure è una destinazione interna autonoma. Ogni giorno ha apertura/chiusura esplicita; un comando copia il lunedì su martedì–venerdì. Il comando dichiara i giorni sostituiti e l’annullamento globale consente di recuperare la configurazione precedente. Le eccezioni restano separate. Nei ritiri, la fascia semplice è mostrata quando è effettivamente in uso; con calendario attivo compare il riferimento agli orari settimanali.

### 7. Stato, esito e salvataggio
[Deliverect: pubblicazione del menù](https://help.deliverect.com/en/articles/7978992-publish-a-menu) esplicita destinatari, prerequisiti e possibili motivi di blocco. [Toast: editor del sito](https://support.toasttab.com/en/article/Optimize-Toast-Websites) distingue bozza e pubblicazione e usa un’anteprima della personalizzazione.

[Shopify: migrazione della barra contestuale di salvataggio](https://shopify.dev/docs/apps/build/app-home/migrate-from-polaris-react/contextual-save-bar) tratta insieme modifiche, salvataggio, annullamento, protezione dall’uscita ed errori. In caso di errore mantiene valori e possibilità di riprovare.

Scelta: il progetto conserva il proprio modello, che salva direttamente le impostazioni della demo. Non introduce un falso pulsante Pubblica. La barra compare solo con modifiche, dichiara che riguarda tutte le sezioni e offre Salva tutto / Annulla modifiche. Il passaggio tra sezioni conserva la bozza. Un errore resta nella barra senza perdere i campi; l’uscita o il ricaricamento attiva l’avviso nativo del browser. Un salvataggio non elimina eventuali modifiche arrivate mentre la richiesta era in corso.

## Criteri del collaudo
Verificare cinque voci primarie, accesso a tutte le funzioni, stato attivo della navigazione, mobile senza overflow della pagina, confronto con tastiera, passaggi della promozione, campi progressivi, conservazione/annullamento della bozza, errore e recupero del salvataggio. Le modifiche persistenti di prova usano il database QA separato. Risultati nel [collaudo UX](24-verifica-ux-gestione.md).
