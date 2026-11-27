# Verifica inserimento visivo del menù

Attività CAT-002, 27 novembre 2026. Intervento nella demo locale, nessuna distribuzione online.

## Funzioni implementate

- Categorie a icone, griglia fotografica con prezzo, filtro dei prodotti presenti nel menù.
- Ricerca per parole parziali, ingredienti e nome del modello anche dopo una rinomina; «pizza alla diavola» trova Pizza Diavola.
- Modifica della scheda esistente, attivazione e disattivazione senza ricreare la ricetta.
- Accesso diretto a Foto dalla fotocamera di ogni scheda; archivio privato e controlli server esistenti conservati.
- Creazione libera dal nome cercato, scelta della categoria e foto personale.
- Modifiche alla bozza; persistenza tramite Salva modifiche.

## Controlli automatici

`npm test`: 37 test riusciti. I quattro test aggiunti verificano ricerca, personalizzazioni, modelli disattivati e voci libere. `npm run typecheck` e build Vinext riusciti. Durante i controlli è stata aggiunta una guardia sulla bevanda opzionale in `kebab-preview.tsx`, necessaria per il controllo TypeScript del codice presente. Catalogo e test delle migrazioni non sono stati modificati nell'ambito di CAT-002. `npm run verifica`: piano coerente.

## Collaudo dell'interfaccia

Controlli eseguiti nell'istanza locale già attiva su `http://127.0.0.1:5173/`, usando il collegamento alle dipendenze in `C:\Users\stock\Downloads\kebab-systems-webapp-deps\node_modules`. Installazioni interrotte su richiesta dell'utente.

| Caso | Esito osservato |
| --- | --- |
| Categoria Pizze e ricerca «pizza alla diavola» | Una scheda Pizza Diavola, foto e prezzo visibili |
| Fotocamera sulla Diavola | Editor aperto direttamente su Foto |
| Prodotto tuo dopo una ricerca senza risultati | Nome cercato precompilato e categoria Pizze selezionata |
| Scheda libera | Nome, ingredienti, prezzo 7,50 € e foto propria impostati |
| Caricamento PNG | Archivio privato restituisce la foto; dicitura La tua foto |
| Salvataggio e ricarica | Voce, prezzo, ingredienti e foto riletti dal server |
| Disattivazione della voce di prova | Voce esclusa da Nel mio menù, ancora modificabile in Tutti i prodotti |
| Tastiera | Tab dalla ricerca raggiunge Svuota ricerca; Escape chiude l'editor e ripristina il focus sulla fotocamera |
| 360 / 390 px | Una colonna di prodotti e tre di categorie; larghezza documento pari alla larghezza disponibile, senza overflow |
| 768 px | Due colonne di prodotti e cinque di categorie, senza overflow |
| 1440 px | Quattro colonne di prodotti e otto di categorie, senza overflow |

La voce sintetica **Pizza prova del gestore** è stata lasciata disattivata nel catalogo demo. La foto caricata per il collaudo è un asset di esempio già presente nel progetto. Nessun ordine o pagamento reale è stato creato; nessuna pubblicazione online.
