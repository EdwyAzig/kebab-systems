# Prodotto e prima versione

In Gestione, **Aggiungi menù** permette di partire da un prodotto esistente, scegliere gli abbinamenti consentiti, impostare il prezzo del pacchetto e comporre la foto della scheda. Foto e scelte ordinabili sono indipendenti: per esempio foto con pizza e Fanta, senza contorno, con soli formati Fanta consentiti. La voce viene creata in Menù senza modificare l'originale e si salva con Salva modifiche. Le bevande non vendute non appaiono nemmeno nell'editor degli abbinamenti; prezzi base, supplementi e totale sono distinti. Verifiche in [Creazione menù](14-verifica-creazione-menu.md).

Il servizio permette a un cliente di scegliere e personalizzare il cibo dal sito del locale, ordinare per il ritiro e seguire la preparazione. Il personale riceve un ordine leggibile e aggiorna lo stato con pochi tocchi. Il proprietario controlla menu, disponibilità e apertura degli ordini.

## Offerta di riferimento

Aggiornata il 2 dicembre 2026 con gli importi indicati dall'utente:

- Lil Bites: 30 euro al mese e 50 euro di attivazione una tantum, per ordini d’asporto dal sito del locale.
- ReBites: 50 euro al mese e 100 euro di attivazione una tantum, per asporto e futuro servizio al tavolo. Ordini al tavolo e QR sono In arrivo e non ancora disponibili.

Nomi e differenza asporto/sala sono confermati dall’utente il 4 dicembre 2026; il servizio al tavolo resta da sviluppare. IVA, fatturazione, dominio, hosting, fotografie, inserimento del menu, assistenza e momento del pagamento restano da definire prima di raccogliere un'accettazione economica. La proposta di prova di 30 giorni resta da confermare nelle condizioni. I tavoli con QR sono soltanto una funzione futura dichiarata; non vengono implementati in questo intervento. Dispositivi e consegne restano fuori da queste inclusioni.

Il sito commerciale separato presenta queste proposte e registra un interesse, senza checkout o acquisto. L'incasso del canone software e il pagamento degli ordini del ristorante sono integrazioni distinte, ancora da collegare. Ricerca e priorita per la vendita in [Profilo, inviti e offerta](27-ricerca-profilo-inviti-offerta.md).

## Percorso cliente

1. Entra nel sito del singolo locale e vede se gli ordini sono aperti, tempi indicativi e orari.
2. Sfoglia le categorie e apre un prodotto con foto, descrizione, prezzo e allergeni forniti dal locale.
3. Seleziona carne, verdure, salse ed extra. Le scelte obbligatorie e i supplementi sono visibili prima di aggiungere al carrello.
4. Controlla quantità, varianti e totale. Sceglie un orario disponibile per il ritiro e inserisce i dati essenziali.
5. Conferma con pagamento al ritiro oppure online, quando l'integrazione sarà pronta.
6. Riceve una pagina privata con codice ordine, dettaglio, stato del pagamento e aggiornamento della preparazione.

Il primo percorso non richiede la creazione di un account cliente. Un codice ordine breve serve al banco; l'accesso ai dettagli richiede un collegamento non prevedibile.

## Percorso cucina

La schermata mostra gli ordini nuovi, in preparazione e pronti, con codice, ritiro previsto, tempo trascorso, varianti e pagamento separato. Il personale accetta, prepara, segna pronto e consegna. Per rifiutare serve una motivazione; se il pagamento è online, lo stato del rimborso deve rimanere visibile finché non è confermato.

Il locale può sospendere gli ordini e modificare il tempo indicativo. L'avviso sonoro richiede una prima attivazione esplicita sul dispositivo e deve avere un equivalente visivo. La perdita di connessione deve essere evidente.

## Percorso proprietario

Il proprietario modifica prodotti, prezzi, opzioni e disponibilità, configura orari e capacità di ritiro, vede cronologia e riepilogo del giorno. Il riepilogo distingue totale ordini, importi da incassare, pagamenti confermati e rimborsi. Non va chiamato utile o rendicontazione fiscale.

### Catalogo deciso dal locale

Per inserire il proprio menù il gestore sfoglia categorie con icone e schede fotografiche oppure cerca il nome scritto sul listino, per esempio «pizza alla diavola». Può partire dal modello trovato, modificare prezzo e ricetta, scegliere una foto illustrativa o caricare la propria. Se il prodotto manca, crea una scheda libera nella categoria scelta. La ricerca comprende anche le schede personali; aggiunte e modifiche restano in bozza fino al salvataggio.

I modelli di partenza non impongono ricette o formati. Il gestore può vendere Kebab Normale e Kebab Maxi come due prodotti distinti, ciascuno a formato unico e con il nome usato dal personale. In alternativa può offrire un solo prodotto con due o più formati, chiamarli liberamente e stabilire i supplementi. Nessuna scelta Piccolo/Medio/Grande è obbligatoria.

Ogni prodotto ha i propri gruppi: formati, carne, verdure, salse, extra, contorni e bevande. Il gestore aggiunge, rinomina, attiva o disattiva le opzioni, sceglie icone, allergeni, prezzi in centesimi, preselezioni e limiti. Può disattivare un intero gruppo. Una carne obbligatoria con una sola opzione disponibile entra nella ricetta senza chiedere una selezione al cliente. Un gruppo di extra può essere assente oppure avere supplementi pari a zero. Anche i prodotti creati liberamente supportano questi gruppi.

Il cliente vede solo i gruppi offerti e le opzioni disponibili. Le scelte fisse restano riconoscibili nella ricetta, nel carrello e in cucina. Gli allergeni aggiunti agli ingredienti valgono anche quando il supplemento è gratuito.

No sulla scheda di una bevanda la nasconde anche dagli abbinamenti dei prodotti; lo stesso vale per i singoli formati disattivati. Un No specifico negli abbinamenti di un prodotto continua a valere anche quando la bevanda è attiva nel locale. La libreria del gestore conserva le schede spente per riattivarle; non sono proposte al cliente.

Per ogni prodotto singolo il gestore può attivare **Consenti menù**. Il cliente personalizza la ricetta e gli extra previsti, poi decide se aggiungere contorno e bevanda; No grazie permette di rifiutare ciascun abbinamento e ordinare soltanto il prodotto. Il gestore decide le scelte disponibili e i supplementi in Opzioni. La funzione vale anche per i piatti e per le schede libere e non richiede una copia del prodotto. Spegnendola, i dati delle scelte si conservano ma il cliente non vede il passaggio. Pizza kebap e piatti supportano anche insalata, pomodoro, cipolla, cavolo rosso e salse, secondo la ricetta configurata dal locale.

## Perimetro

L'estensione della demo del 1 dicembre 2026 (D31) comprende il gestionale azienda, il confronto dei pagamenti, promozioni, profilo e programmi clienti dimostrativi e confezionamento facoltativo. Controlli operativi e Banco rapido sono esclusi dalla navigazione (D38); tavoli con QR, dispositivi e consegne sono rinviati. Il perimetro del pilota reale sotto resta subordinato ai relativi accessi, integrazioni e collaudi: la presenza di una funzione nella demo non ne certifica l'attivazione in produzione.

| Nella prima versione pilota | Dopo il test dei piloti |
| --- | --- |
| Sito responsive con identità del locale | App native e totem |
| Catalogo e personalizzazione | Fattorini e gestione consegne |
| Carrello e ritiro programmato | Fedeltà e campagne marketing |
| Pagamento al ritiro e integrazione online collaudata | Integrazioni POS e registratore telematico |
| Cucina e monitoraggio ordine | Stampanti termiche e display pubblico |
| Prodotti esauriti, orari e pausa ordini | Promozioni e codici sconto complessi |
| Accessi staff e isolamento dei locali | Organizzazioni con più sedi |

## Primo risultato dimostrabile

**Scenario:** il cliente ordina un Kebap da 5 €, con pollo e formaggio da 0,50 €, senza cipolla. Il totale è 5,50 €. In cucina compaiono esattamente queste scelte. Il personale accetta, segna pronto e consegnato; il cliente vede gli aggiornamenti anche ricaricando la pagina.

La demo usa dati sintetici e pagamento al ritiro simulato. Il collaudo del pilota aggiunge due dispositivi distinti, autenticazione staff, persistenza centrale, gestione degli errori e pagamento online in ambiente di test. La lista delle attività in planning/backlog.json specifica le evidenze richieste.
