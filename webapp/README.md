# Kebab Studio web app

**REBITES Demo, 3 dicembre:** prova isolata per visitatore, ripristino dal menu DEMO e rinnovo dopo 24 ore. Guida e QR sono nella stessa barra, senza una seconda fascia sul menù. Profilo → Presenta il servizio / Collabora distingue nome di prova e account con email verificata. Mappa metropolitana con 241 schede, filtri per comune, visite, fonti, orari e Vai su Google/Apple Maps. [Regole, ricerca e verifiche](../docs/31-demo-collaboratori-mappa.md). Le descrizioni storiche sotto vanno lette con gli aggiornamenti D38–D41.

Percorsi attuali: `/` ingresso, `/demo` prova, `/gestione` locale con accesso, `/locale/[slug]` sito del ristorante, `/piattaforma` configurazione riservata dei fornitori. Installazione unica, adattatori predisposti e limiti del collaudo sono nel [registro piattaforma](../docs/30-piattaforma-pagamenti-accessi.md). Nessun file da modificare per ogni nuovo locale. Per assegnare la creazione di un locale, il team imposta `rebites_staff: true` nei metadati applicativi Supabase dell’account del gestore. I locali già associati e gli accessi cucina assegnati restano disponibili.

Negli ordini online con birra, anche inclusa in un menù, il cliente accede con un codice email. In cucina il personale apre la comanda e seleziona **Conferma maggiore età** dopo il controllo del documento di persona. La conferma è associata all’account in quel locale e sblocca incasso e ritiro. Per attivare l’accesso cliente, abilita le nuove registrazioni email su Supabase Auth, configura l’SMTP e includi `{{ .Token }}` nel modello **Magic Link** per inviare il codice. [Accesso via OTP su Supabase](https://supabase.com/docs/reference/javascript/auth-signinwithotp)

Profilo cliente diviso per attività, inviti con registro delle sedi e presentazione commerciale distinta: [ricerca e preparazione alla vendita](../docs/27-ricerca-profilo-inviti-offerta.md), [collaudo](../docs/28-verifica-profilo-inviti-offerta.md). Avviare il frontend commerciale dalla radice con `npm run commerciale` (porta 5175, backend 5173). Le nuove richieste passano da `/api/platform`; non sono acquisti o invii email. Le verifiche manuali dei premi sono solo demo e rifiutate in produzione.

## Gestione azienda, pagamenti e clienti

Dal 1 dicembre 2026 la sidebar comprende Panoramica, Il mio menù, Impostazioni azienda, Pagamenti, Promozioni, Clienti e premi e Confezionamento. Controlli operativi e Banco rapido sono pagine **DA FARE**, con le attività ancora da sviluppare. Tavoli con QR, dispositivi e consegne sono rinviati.

**Impostazioni azienda** raccoglie nome, presentazione, logo e immagine caricati nell'archivio fotografie, colore, dati aziendali, indirizzo, contatti e indicazioni per il ritiro. Le modifiche rimangono in bozza fino a **Salva modifiche**. Il calendario offre fino a tre turni al giorno ed eccezioni per singole date. Il calendario attivo si applica anche ad Appena possibile.

**Pagamenti** confronta 13 fornitori e 17 metodi, con differenze, requisiti, costi e fonti ufficiali verificate il 1 dicembre 2026. Si possono salvare i servizi desiderati e confrontarne fino a tre. Sono preferenze: nessun conto online è collegato. Il checkout usa solo il pagamento al ritiro abilitato, con minimo d'ordine e massimo configurabili; segnare pagato registra una prova e non dialoga con il POS.

**Promozioni** permette codici percentuali o in euro, prodotti inclusi, spesa minima, calendario, fasce, primo ordine e limite di utilizzi. Il server ricalcola lo sconto in centesimi e non somma promozioni e buoni. Il profilo cliente conserva nome, preferiti, ordini associati al profilo, punti e premi. In locale e nella demo pubblica l'identità rimane dimostrativa e condivisa: non è un login cliente globale. L'accesso centrale tra siti diversi e i veri abbonamenti referral restano attività distinte nel backlog.

I punti maturano su ordini **ritirati e pagati**, usando le regole memorizzate nell'ordine. Il riscatto consuma prima i punti vicini alla scadenza, con controllo di concorrenza. Un rifiuto restituisce il buono; un rimborso dell'ordine da cui provengono i punti impedisce di usare un premio non ancora speso. I referral richiedono una verifica manuale della demo e non controllano abbonamenti reali. I buoni di questa versione funzionano nel singolo spazio, non in altri locali.

**Confezionamento** è disattivato inizialmente. Quando il gestore lo attiva, nella cucina compare la checklist dei prodotti e degli accessori richiesti: anche il server impedisce di segnare pronto un sacchetto incompleto.

Per un database D1 locale già esistente applicare una volta `drizzle/0001_platform_records.sql`, con Wrangler `d1 execute site-creator-d1 --local --persist-to .wrangler/state --config dist/server/wrangler.json --file drizzle/0001_platform_records.sql`. Il comando aggiunge soltanto l'archivio dei profili e dei programmi. Netlify usa l'archivio Blobs separato `platform-records`, con letture forti e scritture condizionali; il servizio ordini della demo Blobs conserva i propri limiti transazionali.

Collaudo, limiti e procedura delle prove in [docs/22-verifica-gestione-azienda.md](../docs/22-verifica-gestione-azienda.md).

Demo web responsive con catalogo per locale, configuratore visivo, ordini online e al banco, coda cucina e gestione del menu. Nessun pagamento reale. La ricerca torinese è consultabile in **Gestione → Ricerca Torino**.

## Percorso cliente

Il menù è continuo: su tablet e computer le categorie a sinistra seguono lo scorrimento e portano direttamente alla sezione scelta. Sul telefono una barra indica la categoria corrente e apre il selettore completo, con prodotti a piena larghezza. Piatti di carne e vegetariani condividono la sezione Piatti; farinate e focacce seguono le pizze e le proposte al forno, prima delle bevande. La ricerca trova nomi e ingredienti in tutto il menù, anche con accenti e parole parziali. Verifiche in [docs/11-verifica-menu-cliente.md](../docs/11-verifica-menu-cliente.md).

Il catalogo di partenza comprende panini e arrotolati, menù combinati, pizze, pide e lahmacun, piatti, tacos, fritti, dolci e bevande, oltre a categorie facoltative. Sono modelli commerciali con ricette e prezzi dimostrativi, non copie dei listini dei locali ricercati.

La scelta del prodotto usa passaggi visivi: formato, ingredienti e completamento con patatine e bevanda quando previsti. Il carrello invia un ordine di prova al server e la cucina avanza ricevuto, in preparazione, pronto e consegnato. Un rifiuto conserva il motivo.

Il **kebab builder** distingue i formati. L’arrotolato mostra `kebab_2` e passa a `kebab_1` con l’extra patatine dentro. Il panino mostra `sandwich_2` e passa a `sandwich_1` con lo stesso extra. Patatine a parte e bibite restano accompagnamenti. Le immagini sono illustrative, non fotografie del locale.

## Gestione

**No** sulla scheda di una bevanda la nasconde sia come articolo singolo sia tra gli abbinamenti di tutti i prodotti. Le scelte e i prezzi specifici dei prodotti vengono conservati: riattivare la bevanda non riattiva un'opzione che il gestore ha spento per un prodotto. Applica modifiche aggiorna la bozza; Salva modifiche conserva la scelta. Nella libreria Tutti i prodotti le schede spente rimangono visibili per poterle riattivare; il cliente non le vede. Collaudo in [docs/13-verifica-disponibilita-bevande.md](../docs/13-verifica-disponibilita-bevande.md).

**Consenti menù**, sulla scheda del prodotto e nell'editor Prodotto, permette al cliente di aggiungere contorno e bevanda allo stesso articolo. Ogni abbinamento parte da No grazie e mantiene il proprio supplemento. In Opzioni il gestore configura scelte e prezzi; spegnendo il comando si nasconde il passaggio senza perdere la configurazione. Vale per pizze, piatti e prodotti liberi. Nessuna nuova voce duplicata. La scelta si conserva con Salva modifiche. Pizza Kebap e piatti del modello offrono anche insalata, pomodoro, cipolla, cavolo rosso e salse. Le ricette personalizzate sono conservate.

Il configuratore usa una cornice fotografica comune: bevande e contorni vicini al prodotto, bottiglie e succhi interi, nessun Apri e nessun salto della foto quando si selezionano gli extra. Riferimenti, collaudo e limiti in [docs/12-verifica-configuratore.md](../docs/12-verifica-configuratore.md).

La **scheda prodotto** è uno spazio di lavoro con anteprima cliente e comandi fissi. In Opzioni selezioni il gruppo a icone oppure cerchi un ingrediente; nome e supplemento sono modificabili subito. Dettagli contiene disponibilità, scelta di base, icona e allergeni, oltre a Duplica ed Elimina. Puoi riordinare le sezioni, ripristinare la scheda e cercare le foto. Su telefono l'anteprima si apre quando serve. `Ctrl+Invio` applica la scheda alla bozza; **Salva modifiche** nel menù conserva i dati sul server.

La composizione fotografica cliente è condivisa tra schede, configuratore e carrello: pizza, falafel, hamburger e foto personali mantengono la propria immagine, mentre patatine e bibita compaiono secondo le scelte. Nei menù le patatine incluse sono già mostrate; cambiando bibita o formato cambia anche la foto dell'accompagnamento. Le pizze usano un fondo chiaro e restano intere. Gli extra selezionati sono indicati con icona e nome; le foto sono illustrative.

In **Gestione → Il mio menu** scegli una categoria a icone e cerca il prodotto (per esempio «pizza alla diavola»). La libreria mostra tutte le schede della categoria, con foto e prezzo, anche quelle non attive. Con la spunta aggiungi o togli un prodotto; Modifica apre la ricetta e la fotocamera apre direttamente la scelta o il caricamento della foto. Il filtro Nel mio menù mostra soltanto i prodotti visibili ai clienti. Prodotto tuo crea una voce libera partendo anche dal nome cercato. Premi **Salva modifiche** per conservare la bozza sul server.

Il gestore attiva categorie e prodotti, aggiunge schede libere, modifica nomi, prezzi, ingredienti e allergeni, configura le opzioni dei modelli e carica fotografie JPG, PNG o WebP fino a 5 MB. Le foto caricate rimangono nello spazio privato dell'utente. Le immagini di esempio hanno i crediti in `data/credits.json`, consultabili dal footer.

In **Gestione → Il mio menu → Modifica → Opzioni** può disattivare Formati per vendere Normale e Maxi come schede separate, oppure usare la scorciatoia Normale e Maxi e rinominare ciascuna misura. Può aggiungere verdure e altre scelte, modificare icone, allergeni, supplementi e ingredienti di base, regolare minimo e massimo e spegnere interi gruppi. Una carne obbligatoria unica viene inclusa senza selettore. Per gli extra esiste il comando per azzerare tutti i supplementi. Le stesse funzioni valgono per un nuovo prodotto libero; le personalizzazioni rimangono salvate dopo la ricarica.

## Avvio locale

Richiede Node.js 22.13 o successivo. Su Windows ARM64 il motore workerd richiede un processo Node x64: il progetto principale include uno script `Start-WebApp.ps1` che usa la copia portatile ufficiale predisposta per questo PC. Non contiene un'installazione globale o modifiche permanenti del sistema.

Per un altro ambiente compatibile, installare con `npm run install:ci`, poi `npm run dev`. La demo locale usa l'identità simulata dal runtime Sites solo su loopback. L'anteprima stampata dal comando è normalmente `http://127.0.0.1:5173/`.

Il database D1 locale è separato da quello ospitato. La migrazione iniziale è in `drizzle/0000_yielding_shaman.sql`. Applicarla una sola volta a un database locale vuoto con Wrangler usando la configurazione generata da una build. Per i dettagli del runtime vedere i riferimenti della skill Sites e gli script inclusi.

## Demo su Netlify

La pubblicazione pubblica usa Next.js su Netlify (`npm run build:netlify`), con persistenza su Netlify Blobs e accesso demo senza login Sites. Configurazione in `../netlify.toml` e istruzioni in [docs/20-netlify.md](../docs/20-netlify.md). Non sostituisce l’anteprima locale con D1/R2.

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

## Creare un menù da un prodotto

In Gestione premi **Aggiungi menù**, scegli il prodotto, seleziona contorni e bevande consentiti, poi componi la foto. Puoi includere solo una Fanta e nessun contorno. La foto della scheda è indipendente dalle scelte del cliente. Il prezzo completo è modificabile; i formati più cari hanno solo il supplemento, proposto dai prezzi già configurati. Applica alla bozza e premi **Salva modifiche**. La nuova voce compare in Menù e mantiene una copia della ricetta originale. In **Foto** puoi cambiare la composizione anche in seguito.

Le bevande e i formati non venduti dal locale non compaiono nell’editor degli abbinamenti. Riattivali nella scheda generale della bevanda; i No specifici e i supplementi dei singoli menù vengono conservati. Nei formati, il campo è il supplemento: base 2,00 € e +0,50 € danno 2,50 € totali. Vedi il [collaudo](../docs/14-verifica-creazione-menu.md).

La Gestione usa cinque destinazioni primarie con sezioni interne. Salva tutto salva insieme tutte le modifiche della bozza; Annulla modifiche ripristina i dati salvati. Ricerca e collaudo in ../docs/23-ricerca-ux-gestione.md e ../docs/24-verifica-ux-gestione.md.

Ordini da telefono: lista compatta sotto 720 px, dettaglio, richiami e filtri. La preparazione per quantità si abilita in Impostazioni → Cucina ed è inizialmente disattiva. Il confezionamento rimane per comanda. Il collaudo isolato scripts/test-kitchen-api.mjs richiede il profilo KEBAB_BUSINESS_QA=1 sulla porta 5174; non va eseguito sul locale principale.
