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
| D11 | Banco e cliente inviano alla stessa coda, con canale dell'ordine distinto; nessun pagamento reale | Richiesta sul lavoro del banco e percorso demo verificato |
| D12 | Formati, nomi, numero e composizione delle opzioni dipendono dal singolo prodotto del locale; gruppi disattivabili, extra anche gratuiti e ricetta fissa senza selettori superflui | Chiarimento dell'utente del 25 novembre 2026; CAT-001 |
| D13 | Catalogo versione 3: il caricamento conserva i gruppi salvati; dalla v2 alla v3 si aggiornano solo le bevande del modello demo | Persistenza delle personalizzazioni del locale; aggiornamento bibite del 25 novembre 2026 |
| D13 | Builder cliente: arrotolato `kebab_2` / `kebab_1`, panino `sandwich_2` / `sandwich_1`; il passaggio avviene con l’extra patatine dentro. Accompagnamenti a parte | Correzione dell’utente del 26 novembre 2026: foto distinte per panino e arrotolato |
| D14 | Bevande demo: bibite 33/50 cl (Coca-Cola, Zero, Fanta, Sprite, Pepsi, Estathé), succhi, acqua, ayran e birre classiche 33/66 cl | Richiesta dell’utente del 25 novembre 2026 |
| D15 | Catalogo versione 4: le schede kebab usano le foto del builder; due menu (arrotolato e panino) con patatine medie e bibita; il succo ha una bottiglia propria | Richiesta dell’utente del 26 novembre 2026 |
| D16 | Catalogo versione 5: il menu di partenza è quello di una kebabberia classica (panini e arrotolati, menù con patatine e bibita, pizze, pide e lahmacun, grill, tacos, dolci, bevande). Non è il menu di un locale preciso. Le varianti generate non fanno più parte del catalogo. Chi non ha rinominato o cambiato prezzo riceve il nuovo modello; una scheda già personalizzata resta | Richiesta dell’utente del 26 novembre 2026 |
| D17 | Catalogo versioni 6–8: foto dedicate per le pizze del modello (incluse americana, valdostana, bismarck, salsiccia e friarielli, tonno/cipolla/olive, vegetariana), farinata, falafel e grill; il falafel (prodotto e menù) non usa l’anteprima kebab anche dopo la scelta arrotolato/panino: restano le foto falafel dedicate | Foto prodotto e correzione anteprima menù falafel, 27 novembre 2026 |
| D20 | Catalogo versioni 9–11: Bevande con foto dedicate (bibite, succo, `natural-water`/`sparkling-water`, birre); Fritti con porzioni; dolci con baklava, söbiyet, künefe e kadayıf; lattina/bottiglia 33/50 cl | Foto Bevande, Fritti e Dolci, 27 novembre 2026 |
| D21 | Menu cliente: default sulla prima categoria, tab sticky ovunque, categoria `plates` etichettata «Piatti alla griglia»; catalogo v12 rinomina Falafel→Panino Falafel e Misto→Kebap Misto se il gestore non li ha già cambiati; griglia a una colonna sui telefoni piccoli | Feedback UX scroll/menu del 27 novembre 2026 |

### D18 — Inserimento visivo del menù (27 novembre 2026)

La gestione del menù parte da categorie con icone e da una libreria di schede fotografiche. La ricerca riconosce parole parziali e formule come «pizza alla diavola», conserva la ricerca sul nome del modello anche dopo una personalizzazione e comprende i prodotti creati dal gestore. Il gestore sceglie i prodotti, adatta prezzo e ricetta oppure crea una voce propria. La fotocamera sulla scheda apre direttamente Foto, con caricamento nell'archivio privato esistente. Le immagini di esempio restano indicate come illustrative. Le modifiche si applicano alla bozza e diventano persistenti con Salva modifiche.

### D19 — Composizione fotografica di tutti i prodotti (27 novembre 2026)

Schede cliente, configuratore e carrello condividono la stessa composizione, derivata dalla foto del prodotto e dalle opzioni del locale. Le pizze hanno un fondo chiaro e restano visibili intere; i menù pizza, falafel e hamburger mostrano anche patatine e bibita. Gli accompagnamenti compaiono, cambiano o spariscono con le selezioni; nei menù gli elementi inclusi seguono i gruppi obbligatori del catalogo. Gli extra selezionati sono indicati con icona e nome: la fotografia base rimane illustrativa e non simula una ricetta diversa. Le foto caricate dal locale sono conservate anche scegliendo il pane. Nessuna nuova integrazione o modifica al calcolo dei prezzi.

### D20 — Scheda prodotto come spazio di lavoro (27 novembre 2026)

L'editor del proprietario ha navigazione e azioni sempre raggiungibili, contenuto scorrevole e anteprima laterale su desktop, apribile su telefono. Una sezione di opzioni alla volta sostituisce l'elenco di gruppi chiusi: ricerca trasversale, nomi e supplementi modificabili direttamente, strumenti aggiuntivi sotto Dettagli. Sono disponibili duplicazione delle scelte e riordino delle sezioni. L'anteprima segue scelte di base, nome, prezzo, foto e supplementi inclusi. Foto ricercabili e filtrabili, caricamento esistente e verifica allergeni rimangono nello stesso editor. Ripristina annulla le modifiche della scheda; Applica modifiche aggiorna la bozza del menù. La persistenza resta sul comando Salva modifiche del menù, indicato nel footer.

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
| Q05 | Infrastruttura demo scelta in D10; restano da definire distribuzione di produzione e ruoli per locale | Prima del servizio pubblico | DEV-008 |
| Q06 | Account del fornitore pagamenti, tipo di addebito e responsabilità operative | Prima di integrare i pagamenti | PAY-001 |
| Q07 | Gestione fiscale, allergeni, privacy, conservazione dati e termini | Prima degli ordini reali | OPS-003 |
| Q08 | Capacità, orari, dispositivi e recapiti per ogni locale | Attivazione del singolo pilota | OPS-002 |

Q02–Q04 non bloccano la demo. Per la raccolta dell'interesse si possono indicare prezzi proposti e condizioni ancora da definire; non raccogliere un'accettazione economica sulla base di condizioni incomplete.
