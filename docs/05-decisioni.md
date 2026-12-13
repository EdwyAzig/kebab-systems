# Decisioni e punti aperti

## D46 — Verifica pre-pilota isolata (9 dicembre 2026)

Il primo pilota è asporto con incasso al ritiro. L’accesso cucina si assegna a un account individuale e può essere revocato dal gestore. La piattaforma richiede un account amministratore con secondo fattore. Ordini privati, sottodominio, autorizzazioni, duplicati e riconnessione si verificano su due locali sintetici prima di aprire un locale reale. Lo staging usa un progetto Supabase distinto. Prove ripetibili, misure e verifiche ancora aperte in [Verifica prima del primo locale REBITES](../operations/pilota-rebites.md).

## D45 — Accesso su bites.reflaxel.com (8 dicembre 2026)

La radice di REBITES presenta il modulo di accesso con email, password e controllo di visibilità. Le sessioni valide entrano in `/gestione`. La demo si apre direttamente con `/demo`. Su computer il modulo è a sinistra. Sullo stesso fondo neutro, tre schede a destra illustrano menù, cucina e ritiro con una sequenza di circa tre secondi. Il movimento ridotto mostra le schede ferme. Sui telefoni il modulo occupa una colonna. I sottodomini dei locali continuano ad aprire i rispettivi menù pubblici con la regola D42.

Il team fornisce gli account. «Richiedi accesso» apre la pagina REBITES su Reflaxel e l’API rifiuta la registrazione autonoma. Chi ha già un account può recuperare la password, richiedere di nuovo la conferma dell’indirizzo o contattare l’assistenza. Per il recupero si apre il link nello stesso browser da cui è stato richiesto. Per attivare l’invio in produzione, Supabase Auth deve autorizzare `https://bites.reflaxel.com/api/auth/recupero` e `https://bites.reflaxel.com/accedi` e avere un servizio email configurato.

## D44 — Correzioni pre-pilota e spazio mobile (7 dicembre 2026)

Sul telefono gli avvisi ordine sono temporanei: 5,5 secondi, uscita verso il basso e nuova comparsa soltanto all’aggiornamento. Ricerca e categorie salgono scorrendo verso i prodotti e tornano risalendo. Il desktop conserva i propri controlli e le colonne cucina. La navigazione cliente usa Combo per distinguere i pacchetti dal menù completo.

Consegnare un ordine non pagato richiede incasso esplicito, scritto nella stessa modifica con versione, oppure una consegna senza incasso motivata e registrata che conserva il debito. Nessuna forzatura dei pagamenti online. La cucina blocca solo i ticket interessati e conferma i programmati senza iniziare la preparazione; Blobs usa scritture condizionali ETag per non perdere aggiornamenti concorrenti.

La bozza del listino è esplicitamente locale al dispositivo, distinta dalla pubblicazione. Esaurito per oggi è una disponibilità immediata fino alla mezzanotte del locale, verificata anche sul server e indipendente da vecchie bozze. Pubblicare ricette reali richiede la verifica degli allergeni. Nessuna migrazione: i nuovi campi appartengono ai payload già esistenti. Nessun commit, push o deploy. Verifiche e limiti in [docs/35](35-verifica-pre-pilota-mobile.md).


## D43 — Piani REBITES e richiesta di prova (4 dicembre 2026)

Lil Bites: 30 €/mese e 50 € di attivazione una tantum per l’asporto. ReBites: 50 €/mese e 100 € di attivazione una tantum, con servizio al tavolo e QR dichiarati In arrivo. La differenza futura è confermata dall’utente; non si presentano queste funzioni come disponibili nella demo e non si implementano nuovi flussi al tavolo.

La CTA Voglio provarlo nel mio locale e le schede dei piani portano a un modulo breve nella pagina REBITES. Il piano scelto e la fonte REBITES seguono la richiesta attraverso il trasporto contatti Reflaxel esistente. È una richiesta di contatto, non un acquisto: nessun addebito, durata gratuita o attivazione automatica viene promessa. Prove e modifiche soltanto locali, senza commit e push.

## D42 — REBITES su Reflaxel e domini per locale (3 dicembre 2026)

La presentazione del prodotto entra nel sito Reflaxel esistente in `/rebites`, con demo distinta in `/rebites/demo`. Si conserva il progetto del sito e il suo hosting, senza creare un altro sito commerciale. Viola Reflaxel e arancione REBITES, schermate autentiche ingrandibili, animazioni non necessarie alla leggibilità e header Web & Comunicazione / Software con RE: Showroom, RE: Fabbriche e REBITES.

L’utente sceglie `nomeazienda.bites.reflaxel.com`: menù pubblico alla radice e accesso riservato in `/gestione`, sul motore comune e sullo stesso archivio Supabase. Il server risolve il sottodominio nel registro delle sedi, verifica corrispondenza e autorizzazioni e non si fida di un `owner_id` inviato dal browser. I collegamenti da copiare per Google Maps vengono generati dal backend. Nessuna nuova migrazione e nessuna copia del software per azienda.

DNS, HTTPS e origine pubblica del backend sono passaggi di pubblicazione distinti. La configurazione è unica per piattaforma: non richiede modifiche ai file per ogni cliente. La demo pubblica non viene sostituita da localhost se il backend non è configurato. La precedente presentazione in `platform-site` resta disponibile come percorso storico finché i domini e i flussi commerciali vengono pubblicati su Reflaxel. Fonti tecniche, comportamento e limiti in [docs/32](32-integrazione-reflaxel.md).

## D41 — Ricerca metropolitana e indicazioni (3 dicembre 2026)

La ricerca copre geograficamente i 312 comuni della città metropolitana nel dataset dei confini, non soltanto il comune di Torino. Si aggregano POI OpenStreetMap, raccolta dei menù e pagine commerciali pubbliche, conservando fonti e data dello snapshot. Le 262 schede inizialmente raccolte diventano 241 sedi dopo 21 unioni revisionate; 236 hanno coordinate, 58 hanno orari e i comuni rappresentati sono 54. Non è dichiarato un censimento completo delle attività aperte. Le cinque sedi senza posizione affidabile restano nell’elenco e possono aprire indicazioni per indirizzo. I nomi assenti e i civici incerti rimangono segnalati.

La mappa usa Leaflet e cartografia OpenStreetMap con attribuzione, raggruppa punti vicini e si adatta al comune scelto. Vai offre Google Maps e Apple Maps mediante URL pubblici; non richiede geolocalizzazione. Gli orari sono quelli della fonte, con note per consegna/ritiro o dati discordanti; non si inventa uno stato Aperto ora. Le geocodifiche sono una raccolta una tantum, memorizzata e controllata contro i confini comunali, senza autocomplete Nominatim nel prodotto. Fonti e procedura riproducibile in [docs/31](31-demo-collaboratori-mappa.md).

## D40 — REBITES Demo e collaborazione (3 dicembre 2026)

Il nome nella prova è **REBITES**, secondo la correzione esplicita dell’utente. Guida, QR e Ricomincia si aprono dal marchio DEMO nella barra superiore; non c’è una seconda barra che comprime il menù. Ogni visitatore riceve un cookie opaco HttpOnly e uno spazio demo separato, con generazione rinnovata esplicitamente o dopo 24 ore. Il rinnovo cambia namespace e svuota la prova visibile; non è una cancellazione fisica dei vecchi record. Nome di prova e identità stabile del browser restano, senza diventare un login personale tra dispositivi.

Collaboratore e inviti usano invece l’identità Supabase con email verificata. Per salvare il nome collaboratore, visite o inviti serve accedere; la mappa pubblica non espone nomi, email o token altrui. Più persone possono visitare e presentare la stessa sede, anche dopo un mancato assenso. Il conteggio rappresenta profili distinti con visita dichiarata, non sopralluoghi certificati. Una dichiarazione non può attribuire lo stato verde né un premio.

Per i nuovi inviti il premio massimo di 15 euro segue **il link utilizzato dal gestore per avviare l’attivazione**, bloccato atomicamente per quella sede; non il primo segnalatore. Matura dopo **una mensilità pagata e verificata**, oltre al costo iniziale. Si deduplicano fatture e periodi e si revoca la qualifica in caso di rimborso. Le condizioni già fotografate nei vecchi inviti non vengono riscritte. D34 è superata per esclusività della collaborazione e soglia dei nuovi inviti. Il ritiro del menù resta da concordare con la piattaforma; non si promette spendibilità automatica in tutti i locali. I pagamenti con account esterni e il percorso email su dispositivi fisici restano da collaudare, senza dichiararli operativi grazie ai soli test simulati.

## D39 — Migrazioni Supabase applicate (3 dicembre 2026)

Eseguiti `supabase_0001_init.sql` e `supabase_0002_atomic_orders.sql` sul progetto Kebab-Systems configurato nel server, in una sola transazione. La connessione diretta richiede IPv6 non disponibile in questo ambiente; l'installazione usa il pooler di sessione IPv4 con certificato CA Supabase e verifica TLS completa. Il progetto diverso visibile nel connettore non viene modificato.

Le tre tabelle mantengono RLS e accesso diretto riservato alla service role. La funzione ordini usa `security invoker`, percorso di ricerca vuoto e permesso di esecuzione limitato al server. Dieci verifiche su Postgres hanno superato idempotenza, capacità, numerazione, stato corrente e isolamento dei conteggi tra due locali sintetici; tutti i dati di prova sono stati annullati con rollback. API delle tre tabelle operative e chiamata RPC pubblica rifiutata. Restano aperti accessi staff, isolamento applicativo su due locali/dispositivi e collaudo dei pagamenti: l'installazione non completa da sola le attività del pilota. Evidenze nel [registro della piattaforma](30-piattaforma-pagamenti-accessi.md).

## D38 — Spazi distinti, icone e collegamenti configurabili (2 dicembre 2026)

Prevale l’ultima richiesta dell’utente: Controlli operativi e Banco rapido non vengono sviluppati e le pagine DA FARE escono dalla navigazione. QR e consegne restano rinviati. Profilo e sottosezioni della gestione usano icone grandi e nomi brevi sul telefono, con approfondimenti espandibili. Demo (`/demo`), gestione con accesso (`/gestione`), sito pubblico del locale (`/locale/[slug]`) e presentazione commerciale sono distinti; il motore rimane comune.

D35 è superata per marchio e spendibilità: non si adotta il nome commerciale suggerito dalla conversazione condivisa. Il popup parla di invito, mensilità pagate e buono massimo di 15 euro nel locale di origine; non promette l’utilizzo tra tutti i locali. D36 evolve in Checkout ospitato Stripe, Mollie Connect e PayPal Multiparty, con configurazione iniziale riservata in `/piattaforma` e collegamento del singolo locale nell’interfaccia. Gli altri fornitori restano un confronto. Le verifiche aziendali si completano sui fornitori e la mancanza di account non viene nascosta dietro uno stato “collegato”.

Le sessioni reali usano Supabase Auth verificato dal server, cookie opaco HttpOnly e credenziali cifrate. I dati pubblici escludono elenco dei codici promozionali e identificatori Connect. Il canone del servizio resta separato dal cibo; il premio referral legge fatture e acquisizioni canoniche, distingue test/produzione, deduplica periodi e gestisce revoche. Condizioni di vendita e IVA sono da configurare prima di rendere disponibile il checkout commerciale.

La migrazione Postgres atomica è stata successivamente applicata e verificata in D39. Mancano ancora account e collaudo con i fornitori, permessi staff distinti e gli altri casi del pilota. Le relative attività restano aperte. Implementazione, fonti, installazione unica e limiti: [registro della piattaforma](30-piattaforma-pagamenti-accessi.md).

## D37 - Persistenza centrale Supabase (2 dicembre 2026)

La piattaforma usa un solo progetto Supabase/Postgres per impostazioni, ordini e `platform_records`, isolati per `owner_id` del locale. Non si crea un database per azienda. Con `KEBAB_PERSISTENCE=supabase` (o URL+chiavi presenti) il backend usa `@supabase/supabase-js` sul server; D1 resta per lo sviluppo Workers senza Supabase e Blobs per la demo Netlify. Schema in `webapp/drizzle/supabase_0001_init.sql`. Serve la service role sul server (RLS attivo, nessuna policy pubblica). Chiavi solo in `.env` locale/hosting, mai nel repository. DEV-008 resta aperto per accessi staff distinti e collaudo isolamento tra due locali.

## D36 - Pagamenti: catalogo e Stripe Connect (2 dicembre 2026)

Il catalogo in `webapp/data/payment-research.json` mostra fornitori e metodi con loghi riconoscibili, ordinati per convenienza indicativa in Italia sui listini pubblicati. Una preferenza salvata non collega un conto. Stripe Connect (Accounts v2, addebiti diretti sul conto del locale, dashboard full) è il primo gateway piattaforma da collegare in test: onboarding e PaymentIntent sul server, conferma solo da webhook firmato. Stato ordine e stato pagamento restano distinti. Chiavi solo in variabili d’ambiente. Mollie e gli altri restano nel confronto fino alle integrazioni successive. PAY-001 non è concluso finché onboarding, checkout di test e webhook non sono collaudati con chiavi reali di test.

## D35 - Prompt REBITES sul menù (2 dicembre 2026)

REBITES è il nome commerciale provvisorio della piattaforma negli inviti cliente. Il popup compare dopo tre minuti sul menù cliente, non all’arrivo: scheda compatta con premio fino a 15 euro, usabile nel locale corrente o in un kebabbaro aderente. I dettagli del percorso restano nell’area Inviti. La chiusura si ricorda sul dispositivo; il programma resta disattivabile dal gestore. Il popup è dimostrativo e non equivale a un’adesione pagata. Q01 resta aperto per il nome definitivo.

## D34 - Profilo, inviti e presentazione commerciale (2 dicembre 2026)

Il profilo usa sezioni per attivita. Il programma inviti, facoltativo, propone un menu in buono fino a 15 euro dopo il numero configurato di mensilita pagate e verificate (due come valore iniziale). La sola segnalazione o richiesta di interesse non assegna il premio. Nome, citta e indirizzo con civico individuano la sede; il registro non mostra i referenti. Attribuzione riservata fino all'esito, massimo cinque richieste aperte, attesa di 90 giorni dopo un rifiuto. Condizioni fotografate alla creazione, premio deterministico e scritture condizionali impediscono doppie emissioni dimostrative.

La presentazione commerciale e un frontend autonomo in platform-site e usa le API comuni. Il proxy incluso serve soltanto all'anteprima locale e porta l'identita di prova, non credenziali reali. Nessun marchio della chat condivisa viene adottato. I prezzi indicati dall'utente sono 30 euro/mese + 50 euro di creazione sito e 50 euro/mese + 100 euro di creazione sito: sostituiscono D04 per l'offerta corrente. Nomi dei piani provvisori; inclusioni, IVA e condizioni restano da definire.

Il modulo registra un interesse con attribuzione opaca e idempotenza, senza messaggi, contratti o pagamenti. Le verifiche manuali dei referral sono solo demo e rifiutate in produzione; eventi di fatturazione, identita tra domini, revoche e rimborso dei pasti rimangono CRM-002/MKT-002/PAY-001. Il registro del programma usa un contesto piattaforma configurato sul server; la demo e il collaudo hanno contesti diversi. In collaudo il mock di accesso del browser e disattivato per conservare l'identita QA dedicata anche con cookie della demo principale.

Aggiungi menu usa quattro passaggi: prodotto, abbinamenti, prezzo e anteprima. Ricetta e disponibilita continuano a seguire D24/D25. Le modifiche restano nella bozza fino al normale salvataggio del gestore. Evidenze e limiti in [ricerca e preparazione commerciale](27-ricerca-profilo-inviti-offerta.md) e [collaudo](28-verifica-profilo-inviti-offerta.md).

## D33 - Ordini su telefono e preparazioni riunite (2 dicembre 2026)

Su telefono la cucina diventa una coda ordini compatta con dettaglio completo, richiami visivi e filtri persistenti. La board resta per schermi ampi. La modalità Per quantità è facoltativa, disattivata inizialmente: solo ordini accettati e ricette identiche, con note mantenute per comanda. La preparazione aggregata aggiorna le righe con i controlli versione esistenti; confezionamento, pronto e pagamento rimangono separati. Notifiche push e separazione fra demo e gestionale completo non sono incluse. Ricerca e limiti in docs/25-ricerca-ordini-mobile.md.


## D32 — Gestione organizzata per attività (1 dicembre 2026)

Cinque destinazioni primarie: Panoramica, Ordini, Il mio menù, Clienti, Impostazioni. Promozioni, fedeltà, profili e inviti sono raccolti in Clienti; dati azienda, orari, ritiro, pagamenti e cucina sono impostazioni del locale. Controlli operativi e Banco rapido restano DA FARE sotto Altri strumenti. Ricerca e motivazioni sono in docs/23-ricerca-ux-gestione.md.

Salva tutto mantiene il modello di persistenza comune: tutte le modifiche della bozza vengono salvate insieme, senza introdurre una pubblicazione distinta. Barra contestuale con annullamento, errori persistenti e protezione nativa dall’uscita. Nessun nuovo fornitore o login reale viene attivato dalla revisione UI.


## D31 — Gestione azienda e crescita (1 dicembre 2026)

Un solo motore conserva identità, immagini, contatti, calendario settimanale ed eccezioni del locale. Gestione aggiunge panoramica, impostazioni azienda, pagamenti, promozioni, clienti e premi, cucina e confezionamento. Controlli operativi e Banco rapido sono pagine esplicitamente «DA FARE» con attività elencate. Tavoli con QR, dispositivi e consegne restano rinviati e non vengono esposti come funzioni disponibili.

Il confezionamento è facoltativo e disattivato inizialmente; attivandolo, il server richiede i controlli del sacchetto prima dello stato pronto. Gli orari straordinari prevalgono su quelli settimanali; anche Appena possibile deve rispettare il calendario quando abilitato.

La sezione pagamenti distingue fornitori e metodi, presenta differenze e fonti e conserva le preferenze del gestore. Una preferenza non collega un conto: senza un'integrazione collaudata il checkout offre soltanto il pagamento al ritiro abilitato dal locale. Non si inseriscono chiavi nelle impostazioni pubbliche. La ricerca comprende alternative a Stripe e Mollie. L’evoluzione del catalogo (loghi, ordine per convenienza) e dello scaffold Stripe Connect è in D36.

Sconti e premi sono ricalcolati sul server in centesimi. Un account utilizza l'identità autenticata del runtime; in locale e nella demo pubblica il profilo resta esplicitamente dimostrativo. La riconoscibilità automatica su domini e installazioni diversi richiede un servizio centrale di identità e non viene dichiarata disponibile con il solo profilo demo. Ordini e dati commerciali restano nel contesto autorizzato del locale.

I punti maturano soltanto su ordini ritirati e pagati, con regole fotografate nell'ordine; rifiuti, rimborsi e scadenze non generano punti spendibili. Il referral presenta un nuovo ristoratore, con buono finanziato dalla piattaforma fino a 15 euro dopo verifica delle mensilità pagate. La demo consente una verifica manuale riconoscibile; il collegamento al vero abbonamento e l'utilizzo del buono in altri locali richiedono l'infrastruttura centrale. Il nome commerciale provvisorio negli inviti è REBITES (D35); Q01 resta aperto per il nome definitivo.

Persistenza centrale: con Supabase configurato si applica D37; senza, resta D1/Blobs come sopra.

## Scelte di riferimento

| ID | Scelta | Origine |
| --- | --- | --- |
| D01 | Primi destinatari: kebab shop, con prova su tre locali come obiettivo iniziale | Idea strutturata; numero di piloti proposto nella conversazione |
| D02 | Sito personalizzato, motore riutilizzabile tra locali | Richiesta di personalizzazione nell'idea di base |
| D03 | Tre viste: cliente, cucina e proprietario | Entrambe le conversazioni |
| D04 | Prezzo di riferimento 250 € + 30 €/mese, prova di un mese | Proposta esplicita dell'utente nell'idea strutturata |
| D05 | Direzione grafica chiara con arancione e pannello staff con navigazione scura | Immagine allegata dall'utente il 24 novembre 2026 |
| D06 | Solo web app responsive; nessuna app nativa in questa fase | Richiesta esplicita dell'utente |
| D07 | Icone SVG, fotografie grandi, testi brevi e approfondimenti espandibili; nessuna emoji nell'interfaccia | Correzione dell'utente del 25 novembre 2026 |
| D08 | Configuratore per passaggi, carrello e informazioni in dialoghi coerenti; editor proprietario con quattro schede | Implementazione grafica verificata il 25 novembre 2026 |
| D09 | Animazioni brevi per dialoghi, schede, selezioni, passaggi e prezzi; disattivate con movimento ridotto | Richiesta di animazioni e accessibilità dell'interfaccia |
| D10 | Demo React/TypeScript su Vinext e Workers, D1 per dati, R2 per foto, identità fornita dal runtime Sites | Implementazione in webapp; ambiente ospitato non distribuito |
| D29 | Demo pubblica su Netlify con `next build`, Netlify Blobs per ordini/impostazioni/foto e auth demo riconoscibile; il percorso Vinext/D1/R2 resta per lo sviluppo locale | Richiesta di pubblicazione Netlify del 30 novembre 2026; docs/20-netlify.md |
| D30 | Il seed demo scrive il menù Istanbul curato (~56 prodotti), non il catalogo di partenza D16 «tutto aperto»; ordini seed restano allineati a quel menù | Feedback utente sul menù Netlify del 30 novembre 2026; docs/21-demo-ordini-standard.md |
| D11 | Banco e cliente inviano alla stessa coda, con canale dell'ordine distinto; nessun pagamento reale | Richiesta sul lavoro del banco e percorso demo verificato |
| D12 | Formati, nomi, numero e composizione delle opzioni dipendono dal singolo prodotto del locale; gruppi disattivabili, extra anche gratuiti e ricetta fissa senza selettori superflui | Chiarimento dell'utente del 25 novembre 2026; CAT-001 |
| D13 | Catalogo versione 3: il caricamento conserva i gruppi salvati; dalla v2 alla v3 si aggiornano solo le bevande del modello demo | Persistenza delle personalizzazioni del locale; aggiornamento bibite del 25 novembre 2026 |
| D13 | Builder cliente: arrotolato `kebab_2` / `kebab_1`, panino `sandwich_2` / `sandwich_1`; il passaggio avviene con l’extra patatine dentro. Accompagnamenti a parte | Correzione dell’utente del 26 novembre 2026: foto distinte per panino e arrotolato |
| D14 | Bevande demo: bibite 33/50 cl (Coca-Cola, Zero, Fanta, Sprite, Pepsi, Estathé), succhi, acqua, ayran e birre classiche 33/66 cl | Richiesta dell’utente del 25 novembre 2026 |
| D15 | Catalogo versione 4: le schede kebab usano le foto del builder; due menu (arrotolato e panino) con patatine medie e bibita; il succo ha una bottiglia propria | Richiesta dell’utente del 26 novembre 2026 |
| D16 | Catalogo versione 5: il menu di partenza è quello di una kebabberia classica (panini e arrotolati, menù con patatine e bibita, pizze, pide e lahmacun, grill, tacos, dolci, bevande). Non è il menu di un locale preciso. Le varianti generate non fanno più parte del catalogo. Chi non ha rinominato o cambiato prezzo riceve il nuovo modello; una scheda già personalizzata resta | Richiesta dell’utente del 26 novembre 2026 |
| D17 | Catalogo versioni 6–8: foto dedicate per le pizze del modello (incluse americana, valdostana, bismarck, salsiccia e friarielli, tonno/cipolla/olive, vegetariana), farinata, falafel e grill; il falafel (prodotto e menù) non usa l’anteprima kebab anche dopo la scelta arrotolato/panino: restano le foto falafel dedicate | Foto prodotto e correzione anteprima menù falafel, 27 novembre 2026 |
| D20 | Catalogo versioni 9–11: Bevande con foto dedicate (bibite, succo, `natural-water`/`sparkling-water`, birre); Fritti con porzioni; dolci con baklava, söbiyet, künefe e kadayıf; lattina/bottiglia 33/50 cl | Foto Bevande, Fritti e Dolci, 27 novembre 2026 |
| D21 | Catalogo v12 rinomina Falafel→Panino Falafel e Misto→Kebap Misto se il gestore non li ha già cambiati. La precedente navigazione cliente per categoria filtrata e il nome «Piatti alla griglia» sono superati da D22 | Feedback UX del 27 novembre 2026, aggiornato il 28 novembre 2026 |
| D22 | Menù cliente continuo: sidebar sincronizzata su tablet/computer, selettore categorie e prodotti a piena larghezza su telefono. Piatti di carne e vegetariani sotto Piatti, farinate insieme alle proposte al forno, bevande in fondo. Ricerca globale su nomi e ingredienti | Richiesta e chiarimento dell'utente del 28 novembre 2026; DES-003 |
| D23 | Configuratore fotografico comune, senza Apri e senza spostamenti per gli extra. Catalogo v14 con verdure e salse su pizza kebap e piatti. Consenti menù abilita contorno e bevanda facoltativi sullo stesso prodotto, per scelta del gestore | Riferimenti e chiarimenti dell'utente del 28 novembre 2026; BLD-003 |

### D18 — Inserimento visivo del menù (27 novembre 2026)

La gestione del menù parte da categorie con icone e da una libreria di schede fotografiche. La ricerca riconosce parole parziali e formule come «pizza alla diavola», conserva la ricerca sul nome del modello anche dopo una personalizzazione e comprende i prodotti creati dal gestore. Il gestore sceglie i prodotti, adatta prezzo e ricetta oppure crea una voce propria. La fotocamera sulla scheda apre direttamente Foto, con caricamento nell'archivio privato esistente. Le immagini di esempio restano indicate come illustrative. Le modifiche si applicano alla bozza e diventano persistenti con Salva modifiche.

### D19 — Composizione fotografica di tutti i prodotti (27 novembre 2026)

Schede cliente, configuratore e carrello condividono la stessa composizione, derivata dalla foto del prodotto e dalle opzioni del locale. Le pizze hanno un fondo chiaro e restano visibili intere; i menù pizza, falafel e hamburger mostrano anche patatine e bibita. Gli accompagnamenti compaiono, cambiano o spariscono con le selezioni; nei menù gli elementi inclusi seguono i gruppi obbligatori del catalogo. Gli extra selezionati sono indicati con icona e nome: la fotografia base rimane illustrativa e non simula una ricetta diversa. Le foto caricate dal locale sono conservate anche scegliendo il pane. Nessuna nuova integrazione o modifica al calcolo dei prezzi.

### D20 — Scheda prodotto come spazio di lavoro (27 novembre 2026)

L'editor del proprietario ha navigazione e azioni sempre raggiungibili, contenuto scorrevole e anteprima laterale su desktop, apribile su telefono. Una sezione di opzioni alla volta sostituisce l'elenco di gruppi chiusi: ricerca trasversale, nomi e supplementi modificabili direttamente, strumenti aggiuntivi sotto Dettagli. Sono disponibili duplicazione delle scelte e riordino delle sezioni. L'anteprima segue scelte di base, nome, prezzo, foto e supplementi inclusi. Foto ricercabili e filtrabili, caricamento esistente e verifica allergeni rimangono nello stesso editor. Ripristina annulla le modifiche della scheda; Applica modifiche aggiorna la bozza del menù. La persistenza resta sul comando Salva modifiche del menù, indicato nel footer.

### D22 — Navigazione del menù come indice (28 novembre 2026)

Il menù mostra tutte le sezioni in sequenza. Le categorie sono destinazioni di scorrimento, non filtri: premendo Dolci si arriva ai dolci; scorrendo i prodotti cambia la categoria attiva. Su tablet e computer la sidebar mantiene visibile la voce corrente. Su telefono una barra della categoria apre il selettore completo in un dialogo, lasciando la larghezza ai prodotti. Il marchio e le informazioni di ritiro sono compatti; il grande hero è rimosso dal percorso di ordinazione. Ricerca trasversale con risultati ravvicinati e recupero del menù completo cancellando la ricerca.

Piatti e Piatti vegetariani diventano un'unica destinazione cliente, con sottogruppi Carne e grigliate / Piatti vegetariani quando entrambi presenti. Farinate e focacce seguono le proposte al forno; dolci e bevande chiudono il menù. Si tratta di una presentazione comune derivata dal catalogo disponibile: non cambia categorie salvate, ricette, disponibilità, prezzi o prodotti attivati dal locale. Nessuna migrazione dei dati e nessuna pubblicazione online.

Il riferimento di navigazione consultato è il [caso Nobori di Balloonline](https://balloonline.ro/our-work/nobori-restaurant/), che descrive l'uso di categorie e sottocategorie in una sidebar per un catalogo ampio. Sincronizzazione dello scorrimento e soluzione mobile seguono il chiarimento dell'utente.

### D23 — Configuratore, ingredienti e menù facoltativo (28 novembre 2026)

Schede cliente, anteprima del gestore, configuratore e carrello usano una sola composizione fotografica. Kebab, patatine e bevanda sono ravvicinati; bottiglie e succhi hanno proporzioni coerenti e rimangono nella cornice. Il fondo delle bottiglie resta dietro agli accompagnamenti. Le miniature usano un riquadro di dimensioni definite e `object-fit: contain`. Aggiungere extra non aggiunge etichette nel riquadro fotografico e non sposta l'immagine: le scelte restano leggibili nei selettori e nel carrello. Il comando Apri/Ricomponi è rimosso. Il configuratore ha anteprima e scelte affiancate su computer, anteprima superiore contenuta e comandi fissi sul telefono.

Il catalogo 13 introduce verdure fresche e salsa bianca per Pizza Kebap e relativo menù; il catalogo 14 aggiunge cavolo rosso e verdure sui piatti. Le scelte sono modificabili dal gestore. Le migrazioni integrano solo le ricette ancora corrispondenti ai precedenti modelli, mantenendo nomi, prezzi e ricette personali; le modifiche successive non vengono ripristinate.

**Consenti menù** è una scelta per il prodotto singolo, disponibile sulla scheda del menù del gestore e nell'editor Prodotto. Attiva contorno e bevanda facoltativi, con nessuna preselezione e un No grazie indipendente per entrambi. Il cliente può quindi ordinare solo Pizza Prosciutto, solo il piatto o aggiungere gli abbinamenti consentiti. In Opzioni il gestore decide quali contorni e bevande offrire e i loro supplementi. Spegnere il comando conserva la configurazione ma nasconde il passaggio al cliente; il server rifiuta abbinamenti non consentiti. La scelta resta nella bozza fino a Salva modifiche. Non si crea una voce duplicata. I menù completi già presenti mantengono la propria ricetta e i relativi inclusi.

L'intestazione cliente è ridotta a marchio, disponibilità, tempo e navigazione, senza slogan o blocchi promozionali. Ricerca e categorie rimangono disponibili e lasciano più spazio ai prodotti.

### D24 — Disponibilità condivisa delle bevande (28 novembre 2026)

No sulla scheda di una bevanda la esclude sia dalla vendita singola sia dagli abbinamenti di ogni prodotto. La disponibilità del formato vale anche per il corrispondente formato negli abbinamenti. Le scelte locali del prodotto rimangono indipendenti come vincolo aggiuntivo: riattivare una bevanda non annulla un No specifico, non modifica prezzi e non ripristina opzioni eliminate. Il collegamento usa gli identificatori del catalogo, anche quando il gestore rinomina la bevanda. Le scelte personalizzate prive di una scheda bevanda collegata mantengono la propria disponibilità.

La risoluzione avviene nel catalogo comune usato sia dal cliente sia dal preventivo server. Un vecchio carrello non può ordinare una bevanda disattivata. Un menù con bevanda obbligatoria non è ordinabile se non rimane una scelta disponibile; un prodotto con bevanda facoltativa rimane ordinabile senza bevanda. La libreria del gestore conserva le schede disattivate per consentirne la riattivazione; il filtro Nel mio menù mostra quelle attive. Nessuna migrazione o riscrittura delle ricette salvate.

### D25 — Creazione di menù e foto della scheda (28 novembre 2026)

Il comando **Aggiungi menù** crea una voce distinta nella categoria Menù a partire da un prodotto esistente, anche se non venduto singolarmente. Copia ricetta, formati, extra, allergeni e foto senza modificare l'originale. La nuova scheda è indipendente: modifiche successive alla ricetta originale non la riscrivono. Rimane disponibile anche Consenti menù, per gli abbinamenti facoltativi sul prodotto singolo introdotti in D23.

Il gestore seleziona contorni e bevande del locale: ogni sezione scelta è inclusa nel pacchetto, con una scelta obbligatoria; una sezione senza selezioni non viene creata. È possibile vendere pizza e Fanta senza patatine, oppure consentire solo una bevanda. Il prezzo proposto comprende il prodotto e l'abbinamento meno caro di ciascuna sezione. Le altre scelte hanno come supplemento la sola differenza, modificabile dal gestore. Il prezzo del pacchetto resta modificabile. Il server somma prezzo base e supplementi una sola volta, usando il catalogo salvato.

La composizione fotografica della scheda ha scelte proprie per contorno e bevanda, con Non mostrare. Il gestore può mostrare una Fanta in foto ma offrire più formati nelle opzioni. La composizione viene conservata come configurazione, usando le fotografie esistenti e quelle caricate dal locale; non si genera un nuovo file con un servizio esterno. Schede cliente, gestione e anteprima del gestore la rispettano. Configuratore e carrello seguono le selezioni effettive del cliente. Foto e ricetta restano illustrative e gli allergeni del nuovo menù devono essere verificati.

Le bevande non vendute e i formati disattivati sono nascosti anche nell'editor degli abbinamenti, sia in Foto sia in Dettagli e ricerca. Le opzioni nascoste rimangono memorizzate: un No locale e i relativi supplementi non vengono cancellati. La scheda generale della bevanda rimane il punto per riattivarla. Nell'editor il prezzo del formato è un supplemento: base 2,00 € più 0,50 € significa totale 2,50 €. L'interfaccia mostra il supplemento e il totale con la scelta.

Le modifiche rimangono nella bozza fino a Salva modifiche. Si riusano catalogo, validazione server, API autenticate, D1 e archivio fotografie esistenti. Nessuna nuova migrazione o pubblicazione online.

### D29 — Recupero dalle due chat e copie portabili (30 novembre 2026)

La base del 27 novembre e gli interventi successivi delle due chat vengono ricomposti in ordine cronologico, conservando prima i file danneggiati. I moduli più recenti ancora leggibili e i dati locali non vengono sostituiti con quelli di un catalogo vuoto. Le ricostruzioni necessarie di file azzerati sono indicate nel registro di recupero, distinguendole dai sorgenti originali ritrovati.

La copia da conservare è uno ZIP verificato con manifest SHA-256, comprendente i file reali delle dipendenze e il database locale consistente. Non deve dipendere dai collegamenti a directory di un altro PC. Credenziali, cache e metadati Git danneggiati restano fuori dalla consegna. Nessuna distribuzione o sincronizzazione con servizi esterni è implicita nella creazione del backup. Vedi [recupero del progetto](18-recupero-progetto.md).

## Scelte operative proposte

| ID | Impostazione | Motivo |
| --- | --- | --- |
| P01 | Primo rilascio dedicato al ritiro | Mantiene verificabile il percorso principale |
| P02 | Nessun account obbligatorio per ordinare | Riduce i passaggi del cliente |
| P03 | Prima demo con pagamento al ritiro simulato, poi pagamento online di test | Consente di verificare subito il flusso cucina |
| P04 | React e TypeScript, servizio e archivio sostituibile | Riutilizzo dei componenti e separazione delle regole |
| P05 | Prova di 30 giorni dall'attivazione, prosecuzione esplicita | Permette tempi uguali per i locali attivati in date diverse |
| P06 | Carta e wallet tramite un fornitore, incasso assegnato al singolo ristorante | Evita la redistribuzione manuale degli incassi |

Queste proposte guidano il lavoro reversibile iniziale e possono essere adattate senza ricostruire il perimetro del prodotto.

## Da definire prima dell'offerta e dell'attivazione

| ID | Punto da definire | Quando serve | Attività |
| --- | --- | --- | --- |
| Q01 | Nome del prodotto e marchio del fornitore | Prima dei materiali commerciali finali | OPS-001 |
| Q02 | Momento del pagamento della creazione sito (50/100 euro) e condizioni della prova | Prima di proporre il test ai locali | OPS-001 |
| Q03 | Prezzi con IVA inclusa o esclusa e modalità di fatturazione | Prima della proposta economica | OPS-001 |
| Q04 | Differenze dei piani, dominio, hosting, foto, inserimento menu e assistenza inclusi | Prima della proposta economica | OPS-001 |
| Q05 | Infrastruttura demo: D10 locale e D29 Netlify per la demo pubblica; restano produzione multi-locale e ruoli | Prima del servizio pubblico | DEV-008 |
| Q06 | Account del fornitore pagamenti, tipo di addebito e responsabilità operative | Prima di integrare i pagamenti | PAY-001 |
| Q07 | Gestione fiscale, allergeni, privacy, conservazione dati e termini | Prima degli ordini reali | OPS-003 |
| Q08 | Capacità, orari, dispositivi e recapiti per ogni locale | Attivazione del singolo pilota | OPS-002 |

Q02–Q04 non bloccano la demo. Per la raccolta dell'interesse si possono indicare prezzi proposti e condizioni ancora da definire; non raccogliere un'accettazione economica sulla base di condizioni incomplete.
