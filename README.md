# Sistema di lavoro Kebab

Il 7 dicembre sono state corrette le priorità pre-pilota: avvisi e ricerca mobile a scomparsa, incasso esplicito prima della consegna, ticket indipendenti, conferma dei programmati, bozze e pubblicazione distinte, esauriti giornalieri e controllo allergeni reali. Tutto resta locale, senza commit/push. [Verifiche e limiti](docs/35-verifica-pre-pilota-mobile.md).


Il sito Reflaxel ora contiene i sorgenti della pagina REBITES e della demo incorporata. Il motore predispone i sottodomini `nomeazienda.bites.reflaxel.com`, con menù pubblico e gestione riservata sullo stesso database. [Integrazione, verifiche e configurazione dei domini](docs/32-integrazione-reflaxel.md). La pubblicazione e i DNS non sono dichiarati completati.

Il 3 dicembre la **REBITES Demo** diventa personale e ripristinabile: Guida, QR e Ricomincia sono nel menu DEMO della barra superiore. **Profilo → Presenta il servizio / Collabora** apre la collaborazione con account a email verificata. La mappa comprende 241 sedi in 54 comuni della città metropolitana, con orari disponibili, fonti e indicazioni Google/Apple Maps. Il premio dei nuovi inviti richiede una mensilità pagata e verificata più il costo iniziale. Comportamento, copertura e collaudo: [demo e mappa collaboratori](docs/31-demo-collaboratori-mappa.md).

Il 2 dicembre sono stati semplificati profilo e gestione sul telefono e separati ingresso, demo e area dei locali. Il [registro della piattaforma](docs/30-piattaforma-pagamenti-accessi.md) descrive accesso centrale, configurazione dei fornitori dall’interfaccia e adattatori Stripe/Mollie/PayPal predisposti. Gli account business e il collaudo esterno non sono ancora disponibili; nessun incasso reale è dichiarato attivo. L’installazione iniziale si fa una volta per la piattaforma, senza modificare file per ogni cliente.

Il 2 dicembre sono stati aggiornati profilo cliente, inviti con premio dimostrativo e creazione menù in quattro passaggi. La presentazione commerciale è un frontend separato in [platform-site](platform-site/README.md): gestionale locale su 5173, presentazione su 5175. [Cosa manca prima della vendita](docs/27-ricerca-profilo-inviti-offerta.md) e [verifiche](docs/28-verifica-profilo-inviti-offerta.md). Prezzi proposti: 30 €/mese + 50 € di creazione sito oppure 50 €/mese + 100 € di creazione sito, con inclusioni e condizioni da specificare.

Costruiamo un servizio di ordinazione diretta per piccoli locali: sito con il marchio del ristorante, ordini dal telefono e dal banco, pannello cucina e gestione del menu. Il motore è comune e i contenuti si personalizzano tramite configurazione.

## Stato attuale

Il 30 novembre 2026 il progetto è stato recuperato dalle due chat locali e dai file rimasti leggibili. Il [registro di recupero](docs/18-recupero-progetto.md) distingue i sorgenti ritrovati dalle ricostruzioni necessarie e descrive lo ZIP completo da conservare.

È disponibile la [web app dimostrativa](webapp/README.md): menù continuo con categorie sincronizzate, configuratore visivo, carrello, ordini al banco e online, cucina e gestione di prodotti, opzioni, allergeni e foto. In locale la demo usa D1/R2; su Netlify usa Blobs. Dal 3 dicembre ciascun browser ha uno spazio demo distinto e ripristinabile. Il selettore delle tre viste simula i ruoli dentro quella prova. Gli account collaboratori e gli inviti reali usano il servizio centrale separato; nessun pagamento reale o locale attivato è dichiarato collaudato.

Il menù cliente ha un indice laterale su tablet e computer e un selettore categorie dedicato sul telefono. Piatti di carne e vegetariani condividono la sezione Piatti; farinata e focacce precedono piatti, dolci e bevande. Risultati e controlli sono nel [collaudo del menù cliente](docs/11-verifica-menu-cliente.md).

La grafica è stata rifatta con icone SVG, dialoghi animati, editor a schede e layout responsive. Le verifiche sono riportate nel [registro grafico](docs/06-verifica-grafica.md). La ricerca contiene 59 schede di fonti menu e 578 prodotti osservati, con un audit distinto delle 77 voci della directory: non è un censimento ufficiale dei locali aperti.

La navigazione di Gestione è stata raccolta in cinque aree: Panoramica, Ordini, Il mio menù, Clienti e Impostazioni. Le scelte seguono una [ricerca sulle guide ufficiali dei gestionali](docs/23-ricerca-ux-gestione.md); i risultati sono nel [collaudo UI/UX](docs/24-verifica-ux-gestione.md).

Gli Ordini hanno una [vista dedicata al telefono](docs/26-verifica-ordini-mobile.md), con coda compatta, richiami e preparazione per quantità facoltativa. La [ricerca sui gestionali](docs/25-ricerca-ordini-mobile.md) documenta le scelte.

## Da dove partire

La Gestione comprende impostazioni azienda, calendario, confronto dei pagamenti, promozioni, programmi clienti e confezionamento facoltativo. Controlli operativi e Banco rapido sono esclusi dalla navigazione su richiesta dell’utente. Il collaudo iniziale è in [funzioni del gestionale](docs/22-verifica-gestione-azienda.md); l’evoluzione dei collegamenti e i limiti di produzione sono nel registro del 2 dicembre sopra.

La Gestione comprende **Aggiungi menù**: crea una proposta da un prodotto esistente, scegli gli abbinamenti venduti dal locale, i supplementi e la composizione della foto. Percorso, salvataggio e controlli sono documentati nel [collaudo della creazione menù](docs/14-verifica-creazione-menu.md).

1. Leggere [prodotto e perimetro](docs/01-prodotto.md).
2. Consultare [stile e schermate](docs/02-design.md), insieme al [mockup originale](assets/references/istanbul-kebab-concept.png).
3. Seguire [metodo di lavoro e calendario](docs/04-lavorazione.md).
4. Eseguire `npm run stato` per vedere attività e prossimi passi; `npm run verifica` controlla la coerenza del piano. Non occorre installare pacchetti: serve Node.js 22 o successivo.

Per avviare la demo su questo PC eseguire `./Start-WebApp.ps1` da PowerShell, poi aprire `http://127.0.0.1:5173/`. Lo script usa Node x64 portatile per il runtime locale. Installazione, dati e limiti sono documentati nel [README della web app](webapp/README.md). I controlli del piano non sostituiscono il collaudo funzionale completo previsto da QA-001.

## Materiali di progetto

| File | Uso |
| --- | --- |
| [Specifiche](docs/01-prodotto.md) | Offerta, MVP e criteri del primo risultato |
| [Design](docs/02-design.md) | Interpretazione del riferimento e comportamento delle viste |
| [Architettura](docs/03-architettura.md) | Moduli, dati, autorizzazioni e contratti del flusso ordini |
| [Lavorazione](docs/04-lavorazione.md) | Priorità, calendario, collaudo e consegne |
| [Decisioni](docs/05-decisioni.md) | Scelte consolidate e questioni aperte |
| [Backlog](planning/backlog.json) | Fonte unica per stato, dipendenze ed evidenze delle attività |
| [Procedura piloti](operations/piloti.md) | Demo, attivazione e valutazione dei tre locali |
| [Scheda locale](operations/templates/scheda-locale.md) | Raccolta dei dati per un'attivazione |
| [Scheda feedback](operations/templates/feedback.md) | Problemi e risultati osservati durante la prova |
| [Registro contatti](operations/contatti.md) | Visite, interesse e prossimo passo |
| [Dati demo](fixtures/istanbul-kebab.json) | Esempio sintetico per il configuratore |
| [Token grafici](src/styles/tokens.css) | Base riutilizzabile dei colori e delle dimensioni |
| [Web app](webapp/README.md) | Avvio, funzioni disponibili e limiti della demo |
| [Netlify](docs/20-netlify.md) | Build, variabili e limiti della demo pubblica |
| [Verifica grafica](docs/06-verifica-grafica.md) | Evidenze del rifacimento dell'interfaccia |
| [Dispositivi](operations/dispositivi.md) | Configurazione del banco e della cucina |

## Fonti iniziali

- [Conversazione con l'idea strutturata](https://chatgpt.com/share/6b05a232-d5b0-83eb-8040-f24136b31235).
- [Conversazione con l'idea di base](https://chatgpt.com/share/6b05a292-9c9c-83eb-9279-08aecc81081a).
- Immagine allegata dall'utente il 24 novembre 2026, conservata in `assets/references/istanbul-kebab-concept.png`. È un concept di prodotto, non una schermata già funzionante. Istanbul Kebab è il nome del locale dimostrativo; il nome commerciale della piattaforma resta da scegliere.

Le proposte delle vecchie conversazioni non sono tutte requisiti: prevalgono il prezzo espresso dall'utente nell'idea strutturata e il riferimento grafico allegato. Le decisioni ancora aperte sono riportate esplicitamente.
