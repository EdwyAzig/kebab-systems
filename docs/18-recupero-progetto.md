# Recupero del progetto — 30 novembre 2026

## Fonti e ordine delle modifiche

Le due chat indicate dal proprietario sono **Migliora l’inserimento del menù** e **Riorganizza il menu per categorie**, entrambe presenti su questo PC. Sono state lette le registrazioni locali delle modifiche effettive, oltre alla cronologia dei turni disponibile nell'app.

- Il commit `f8369c28fdd8f7dc5770f94ec136706c4feafd3f`, del 27 novembre alle 17:58 italiane, contiene già i 42 interventi registrati nella prima chat (39 applicazioni di modifiche e 3 operazioni sui file).
- I successivi 68 interventi della seconda chat (51 applicazioni di modifiche e 17 operazioni sui file) sono stati ricostruiti e riapplicati in ordine cronologico in una cartella separata, prima di riportare i risultati nel progetto.
- Due contesti CSS erano stati modificati anche fuori dalle applicazioni registrate: sono stati riallineati alle ultime regole visibili nella cronologia.
- La cronologia completa dei 110 interventi è conservata in `recovery/2026-11-30_144051/cronologia-completa.json`. Il file non contiene le conversazioni personali esterne al progetto.

## File e dati recuperati

Ripristinati menù continuo, sidebar e navigazione telefono, configuratore fotografico senza Apri, stabilità degli extra, verdure e salse per pizza kebap e piatti, Consenti menù, disponibilità condivisa delle bevande, nuovo creatore di menù, composizione indipendente della foto e supplementi dei formati. Ripristinati anche README, decisioni, backlog, script di verifica, fixture e documenti danneggiati recuperabili da Git.

I moduli del centro ordini, ritiro programmato, checkout e cucina erano rimasti nella cartella, ma la pagina principale era tornata alla versione precedente. Sono stati preservati e ricollegati. `checkout.css` e `kitchen-ticket.tsx`, trovati vuoti, sono stati ricostruiti usando i componenti, gli stili, i contratti server e le verifiche rimaste nei documenti 15–17. Queste due ricostruzioni mantengono il comportamento disponibile, senza affermare una corrispondenza grafica esatta al file perso.

Il database D1 locale è leggibile e contiene 5 ordini e una configurazione del locale. È stata conservata una copia SQLite consistente tramite backup del database, oltre ai file originali. Le preferenze del locale non sono state riscritte. La foto Söbiyet, inizialmente danneggiata, è stata recuperata dal proprietario, verificata e rimessa in uso. Non rimane l'esclusione temporanea della foto.

Recuperati anche i due caricamenti fotografici della gestione dal bucket locale precedente: immagini verificate, riferimenti e metadati originali conservati. Il bucket corrente era vuoto; il ripristino aggiunge soltanto questi due oggetti e conserva una copia del database precedente all'intervento.

## Controlli

- TypeScript senza errori; runner Node senza fallimenti: 89 test di comportamento e un file vuoto conteggiato dal runner come esito, per 90 esiti totali. Coperti prezzi server, disponibilità, menù, foto, confezioni, ritiro e regole cucina.
- Build Vinext completata. Verifica del piano riuscita.
- Browser: 56 prodotti del locale, 18 bevande, 5 ordini nello storico; nessun errore di caricamento dei dati.
- Nuovo menù da Pizza di Pollo: Fanta 33/50 cl, differenza bottiglia 0,50 €, Ayran assente e anteprima composta correttamente. Bozza chiusa senza aggiungere voci al catalogo.
- Pizza Margherita a 6,50 € nel checkout dedicato; articolo di prova rimosso. Nessun ordine inviato e nessun pagamento modificato.
- Checkout e cucina a 390 px senza overflow orizzontale; storico cucina con 5 comande; foto Söbiyet caricata correttamente. Vista temporanea telefono ripristinata.

## Copie di sicurezza

La copia iniziale dei file danneggiati è in `recovery/2026-11-30_144051/prima-del-recupero.zip`, con manifest SHA-256. Le directory delle dipendenze incomplete sono state conservate e sono escluse dal prodotto e dalla compilazione.

La consegna è `recovery/kebab-systems-recuperato-2026-11-30.zip`: codice, immagini, runtime Node Windows x64, dipendenze come file reali e dati locali. Non usa collegamenti a cartelle del vecchio PC. Sono esclusi credenziali, cache, copie parziali e metadati Git danneggiati. Il manifest dell'archivio riporta dimensione e SHA-256 dei file; la copia viene verificata con CRC ZIP e hash del contenitore.

Il registro finale dell'archivio si trova accanto allo ZIP. Non è stata eseguita alcuna pubblicazione online né alcun caricamento su Drive. Per l'avvio locale estrarre la cartella e usare `Start-WebApp.ps1`.

Anche `webapp/tests/order-centre.test.mts` era vuoto e non è stato recuperato. È conservato come trovato e non costituisce una verifica del centro ordini. Le schermate del centro ordini sono state verificate nel browser come indicato sopra.

## Esito della copia

Archivio creato con file reali e verificato integralmente: CRC ZIP e SHA-256 di ogni file confrontati con il manifest, senza duplicati o collegamenti simbolici. Copia inclusa della cronologia: `CRONOLOGIA-RECUPERO.json`. I database inclusi sono snapshot SQLite consistenti con controllo di integrità riuscito. Il registro esterno `recovery/backup-verificato.json` riporta quantità, dimensioni e hash dello ZIP finale.

Il controllo `git diff --check` non è eseguibile integralmente a causa di oggetti mancanti nel Git originale. Questi metadati sono conservati nella cartella originale ed esclusi dalla copia portabile; il problema non impedisce i controlli TypeScript, test, build e piano già eseguiti.
