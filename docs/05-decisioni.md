# Decisioni e punti aperti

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
| Q02 | Pagamento dei 250 € all'avvio o dopo la prova; eventuale acconto | Prima di proporre il test ai locali | OPS-001 |
| Q03 | Prezzi con IVA inclusa o esclusa e modalità di fatturazione | Prima della proposta economica | OPS-001 |
| Q04 | Dominio, hosting, fotografie, inserimento menu e assistenza inclusi nei 250 € e nei 30 € | Prima della proposta economica | OPS-001 |
| Q05 | Infrastruttura demo: D10 locale e D29 Netlify per la demo pubblica; restano produzione multi-locale e ruoli | Prima del servizio pubblico | DEV-008 |
| Q06 | Account del fornitore pagamenti, tipo di addebito e responsabilità operative | Prima di integrare i pagamenti | PAY-001 |
| Q07 | Gestione fiscale, allergeni, privacy, conservazione dati e termini | Prima degli ordini reali | OPS-003 |
| Q08 | Capacità, orari, dispositivi e recapiti per ogni locale | Attivazione del singolo pilota | OPS-002 |

Q02–Q04 non bloccano la demo. Per la raccolta dell'interesse si possono indicare prezzi proposti e condizioni ancora da definire; non raccogliere un'accettazione economica sulla base di condizioni incomplete.
