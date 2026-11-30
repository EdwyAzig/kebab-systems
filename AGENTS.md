# Istruzioni per lavorare sul progetto

Leggere README.md e docs/05-decisioni.md prima di implementare. Per interventi funzionali consultare docs/01-prodotto.md e docs/03-architettura.md; per l'interfaccia consultare docs/02-design.md e l'immagine in assets/references.

- Comunicare e scrivere i testi del prodotto in italiano. Usare identificatori del codice in inglese.
- Conservare il motore comune; personalizzare i locali tramite configurazione, contenuti e tema. Non duplicare l'applicazione per ogni cliente.
- Il riferimento iniziale ├¿ bianco, grigio chiaro e arancione. Tenere separate le viste cliente, cucina e proprietario.
- Scegliere attivit├á con dipendenze completate da planning/backlog.json. Aggiornare stato ed evidenza quando il lavoro ├¿ effettivamente concluso. Non segnare come completata una funzione solo progettata.
- Tenere separati stato ordine e stato pagamento. Calcolare i prezzi sul server usando il catalogo del locale. Memorizzare importi in centesimi.
- Ogni operazione sui dati di un locale deve verificarne l'accesso sul server. Il filtro nell'interfaccia non ├¿ isolamento dei dati.
- Demo e produzione devono essere riconoscibili. Non presentare pagamenti simulati, persistenza locale o aggiornamenti nello stesso browser come integrazioni reali.
- Eseguire i controlli appropriati al cambiamento. Per il piano usare npm run verifica. Per il prodotto verificare i casi di accettazione della relativa attivit├á e annotarne il risultato.
- Aggiornare le decisioni quando cambiano perimetro o architettura. Procedere autonomamente nelle implementazioni reversibili autorizzate, senza introdurre passaggi di approvazione ulteriori.
- Non inserire credenziali o dati di clienti reali nelle fixture, nelle schermate di esempio o nei log del repository.
