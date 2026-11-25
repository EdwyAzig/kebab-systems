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
| D13 | Builder cliente: `kebab_2` di base, `kebab_1` con extra patatine dentro; accompagnamenti a parte | Correzione dell’utente del 25 novembre 2026: due foto fisse al posto del set combinazioni |
| D14 | Bevande demo: bibite 33/50 cl (Coca-Cola, Zero, Fanta, Sprite, Pepsi, Estathé), succhi, acqua, ayran e birre classiche 33/66 cl | Richiesta dell’utente del 25 novembre 2026 |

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
