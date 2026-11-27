# Kebab Studio web app

Demo web responsive con catalogo per locale, configuratore visivo, ordini online e al banco, coda cucina e gestione del menu. Nessun pagamento reale. La ricerca torinese è consultabile in **Gestione → Ricerca Torino**.

## Percorso cliente

Il menu è diviso in sezioni. Il catalogo di partenza comprende 50 proposte kebab, 15 pizze, 10 fritti, falafel e bevande, oltre a categorie facoltative. Sono modelli commerciali con ricette e prezzi dimostrativi, non copie dei listini dei locali ricercati.

La scelta del prodotto usa passaggi visivi: formato, ingredienti e completamento con patatine e bevanda quando previsti. Il carrello invia un ordine di prova al server e la cucina avanza ricevuto, in preparazione, pronto e consegnato. Un rifiuto conserva il motivo.

Il **kebab builder** distingue i formati. L’arrotolato mostra `kebab_2` e passa a `kebab_1` con l’extra patatine dentro. Il panino mostra `sandwich_2` e passa a `sandwich_1` con lo stesso extra. Patatine a parte e bibite restano accompagnamenti. Le immagini sono illustrative, non fotografie del locale.

## Gestione

La **scheda prodotto** è uno spazio di lavoro con anteprima cliente e comandi fissi. In Opzioni selezioni il gruppo a icone oppure cerchi un ingrediente; nome e supplemento sono modificabili subito. Dettagli contiene disponibilità, scelta di base, icona e allergeni, oltre a Duplica ed Elimina. Puoi riordinare le sezioni, ripristinare la scheda e cercare le foto. Su telefono l'anteprima si apre quando serve. `Ctrl+Invio` applica la scheda alla bozza; **Salva modifiche** nel menù conserva i dati sul server.

La composizione fotografica cliente è condivisa tra schede, configuratore e carrello: pizza, falafel, hamburger e foto personali mantengono la propria immagine, mentre patatine e bibita compaiono secondo le scelte. Nei menù le patatine incluse sono già mostrate; cambiando bibita o formato cambia anche la foto dell'accompagnamento. Le pizze usano un fondo chiaro e restano intere. Gli extra selezionati sono indicati con icona e nome; le foto sono illustrative.

In **Gestione → Il mio menu** scegli una categoria a icone e cerca il prodotto (per esempio «pizza alla diavola»). La libreria mostra tutte le schede della categoria, con foto e prezzo, anche quelle non attive. Con la spunta aggiungi o togli un prodotto; Modifica apre la ricetta e la fotocamera apre direttamente la scelta o il caricamento della foto. Il filtro Nel mio menù mostra soltanto i prodotti visibili ai clienti. Prodotto tuo crea una voce libera partendo anche dal nome cercato. Premi **Salva modifiche** per conservare la bozza sul server.

Il gestore attiva categorie e prodotti, aggiunge schede libere, modifica nomi, prezzi, ingredienti e allergeni, configura le opzioni dei modelli e carica fotografie JPG, PNG o WebP fino a 5 MB. Le foto caricate rimangono nello spazio privato dell'utente. Le immagini di esempio hanno i crediti in `data/credits.json`, consultabili dal footer.

In **Gestione → Il mio menu → Modifica → Opzioni** può disattivare Formati per vendere Normale e Maxi come schede separate, oppure usare la scorciatoia Normale e Maxi e rinominare ciascuna misura. Può aggiungere verdure e altre scelte, modificare icone, allergeni, supplementi e ingredienti di base, regolare minimo e massimo e spegnere interi gruppi. Una carne obbligatoria unica viene inclusa senza selettore. Per gli extra esiste il comando per azzerare tutti i supplementi. Le stesse funzioni valgono per un nuovo prodotto libero; le personalizzazioni rimangono salvate dopo la ricarica.

## Avvio locale

Richiede Node.js 22.13 o successivo. Su Windows ARM64 il motore workerd richiede un processo Node x64: il progetto principale include uno script `Start-WebApp.ps1` che usa la copia portatile ufficiale predisposta per questo PC. Non contiene un'installazione globale o modifiche permanenti del sistema.

Per un altro ambiente compatibile, installare con `npm run install:ci`, poi `npm run dev`. La demo locale usa l'identità simulata dal runtime Sites solo su loopback. L'anteprima stampata dal comando è normalmente `http://127.0.0.1:5173/`.

Il database D1 locale è separato da quello ospitato. La migrazione iniziale è in `drizzle/0000_yielding_shaman.sql`. Applicarla una sola volta a un database locale vuoto con Wrangler usando la configurazione generata da una build. Per i dettagli del runtime vedere i riferimenti della skill Sites e gli script inclusi.

## Controlli

```text
npm run typecheck
npm test
npm run build
```

I test coprono prezzi, quantità, formati, menu combinati, allergeni delle opzioni, disponibilità e transizioni. Il controllo del piano generale rimane nella cartella superiore: `npm run verifica`.

## Dati e limiti della demo

Le impostazioni e gli ordini sono persistenti in D1 e separati per identità dell'utente. Le immagini caricate usano R2 con accesso controllato. Le richieste al server ricalcolano i prezzi, controllano disponibilità e transizioni, deduplicano le conferme e rifiutano modifiche simultanee basate su una versione vecchia dell'ordine.

Il sito è una demo privata: il selettore Cliente/Cucina/Gestione simula i ruoli nello stesso spazio del proprietario. Non è ancora la separazione dei ruoli di un servizio pubblico multi locale. Il ritiro usa un orario indicativo, senza prenotazione di capacità o calendario delle aperture. I prezzi possono cambiare mentre un utente sceglie: il server richiede la riconferma del totale corrente; non c'è ancora una transazione di capacità e pagamento.

I riepiloghi sono importi di prova, non incassi o documenti fiscali. La stampa, i pagamenti live, le notifiche esterne e l'attivazione di locali reali restano fuori da questa versione. Foto e suggerimenti di ingredienti non certificano allergeni o assenza di contaminazione.

## Ricerca Torino

`data/torino.json` è generato dai file in `../research/` con `python ../scripts/sync-research.py`. Le schede contengono URL, prodotti osservati e limiti. Le voci della directory OSM hanno un audit separato per evitare di contare omonimi e menu delivery come sedi fisiche certe. Nessuna attività è stata contattata.
