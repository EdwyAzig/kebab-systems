# Stile e interfacce

D44 aggiorna la navigazione mobile: categorie visibili in una fila scorrevole, etichetta Combo, ricerca e categorie che salgono scendendo tra i prodotti e tornano risalendo. Avviso ordine temporaneo sopra il menù, con uscita animata verso il basso; il contenuto non si sposta. Cucina con filtri di stato compatti e maggiore risalto a numero, rimozioni e azione successiva. La precedente descrizione del selettore categorie è superata. [Verifica corrente](35-verifica-pre-pilota-mobile.md).


Dal 3 dicembre la barra **REBITES Demo** raccoglie guida, QR e ripristino in un menu compatto, senza una fascia aggiuntiva sopra il menù. Collabora usa tre destinazioni con icone, filtri nativi sul telefono e schede dei locali con un’azione Vai ben visibile. Punti e raggruppamenti della mappa affiancano icona, stato e conteggio; il colore non è l’unico segnale. La fonte e l’eventuale incertezza degli orari sono visibili nel dettaglio. [Collaudo corrente](31-demo-collaboratori-mappa.md).

Il profilo cliente su telefono usa un selettore di sezione a tutta larghezza, con etichetta e controllo nativo da almeno 50 px; le schede orizzontali restano per tablet e computer. La pagina mantiene 16 px di margine, saluto compatto, tre indicatori brevi e schede senza spazi vuoti eccessivi. L’avviso Profilo di prova resta visibile e permette di espandere i dettagli della demo. Ordini, preferiti, buoni e moduli si dispongono in una colonna, con controlli raggiungibili al tocco. Vedi [verifica del profilo mobile](29-verifica-profilo-mobile.md).

Il riferimento principale è [il concept allegato](../assets/references/istanbul-kebab-concept.png). Le tre esperienze condividono marchio, colori e componenti, con una densità diversa: il cliente sceglie il cibo, la cucina legge e agisce rapidamente, il proprietario gestisce il locale.

## Direzione visiva

Fondi bianchi e grigio chiaro, testo quasi nero, arancione per l'azione primaria, verde per conferme e pagamenti confermati. Fotografie grandi, schede arrotondate, ombre leggere, icone SVG coerenti e navigazione staff scura. Non usare emoji: pollo, vitello, verdure, salse, formati e contorni hanno un'icona e un'etichetta breve. Il colore non sostituisce il testo o il segno di selezione.

I colori iniziali sono un'interpretazione del concept, non un campionamento esatto. I token sono in `src/styles/tokens.css`. L'arancione scuro del pulsante con testo bianco va preferito all'arancione decorativo; verificare il contrasto di ogni abbinamento nella realizzazione.

Il nome Istanbul Kebab e il simbolo del concept sono dimostrativi. Non estrarre le fotografie dalla tavola per usarle come foto reali dei prodotti. Per la demo usare immagini con diritti d'uso documentati o segnaposto; per i piloti raccogliere logo e fotografie del locale.

## Componenti comuni

| Componente | Comportamento |
| --- | --- |
| Pulsante primario | Altezza minima 48 px, etichetta concreta e stato di invio visibile |
| Scheda prodotto | Foto, nome, prezzo e icona di aggiunta; dettagli nel configuratore |
| Gruppo di opzioni | Selezione singola per la carne, multipla per verdure ed extra; limiti espliciti |
| Prezzo | Importo coerente con la selezione, supplementi indicati singolarmente |
| Stato | Testo e icona oltre al colore; pagamento distinto dalla preparazione |
| Barra carrello | Riepilogo e azione raggiungibili sul telefono senza coprire i campi |
| Avviso di errore | Vicino all'azione, con indicazione utile per riprovare senza duplicare l'ordine |

## Schermate cliente

**Home e menu:** marchio, stato degli ordini e tempo di preparazione compatti, poi un menù continuo con tutte le sezioni. Su tablet e computer le categorie restano a sinistra: il clic scorre fino alla sezione; lo scorrimento dei prodotti aggiorna la categoria attiva e, se necessario, sposta anche la sidebar per mantenerla visibile. Il riepilogo ordine è a destra sui computer ampi. Su telefono i prodotti occupano tutta la larghezza: una barra mostra la categoria corrente e apre un selettore a schede per raggiungere direttamente qualsiasi sezione. Il menù scorre nella propria area e il carrello inferiore ha spazio riservato. Piatti di carne e vegetariani sono raccolti sotto **Piatti**, con sottogruppi distinti; farinate e focacce seguono pizze e altre proposte al forno, prima di piatti, fritti, dolci e bevande. Il raggruppamento cliente conserva categorie e identificatori del catalogo del gestore. La ricerca globale riconosce nomi, ingredienti, accenti e parole parziali e riunisce i risultati senza sezioni intermedie. Le foto restano intere; sulle schede compaiono nome, ingredienti brevi e prezzo. La precedente navigazione a filtri è superata dalla decisione D22.

**Prodotto:** su tablet e desktop il configuratore usa i passaggi formato, ingredienti e abbinamenti. Su telefono la foto e il formato selezionato restano visibili in una fascia compatta in alto. Formato, ricetta, extra e abbinamenti scorrono nel pannello centrale, con quantità, totale e azione nella barra inferiore. Quando il locale offre contorno o bevanda, dopo il formato compare «Completa il tuo menù» e scorre il pannello fino alle scelte disponibili. «Ingredienti e allergeni» è una sezione informativa espandibile in fondo e riporta gli allergeni delle opzioni selezionate prima della conferma.

L'anteprima fotografica resta ferma quando si selezionano gli extra. Nessun Apri, Ricomponi o etichetta aggiuntiva sotto la foto: i prodotti e gli accompagnamenti sono una composizione compatta, con proporzioni adattate al formato e bottiglie appoggiate dietro agli accompagnamenti. La cornice della foto e i comandi non dipendono dall'altezza delle immagini. Le miniature di succhi, acqua e bibite restano intere. Il gestore dispone di **Consenti menù** sulla scheda e in Prodotto: il cliente vede Contorno e bevanda solo quando consentiti, con due No grazie indipendenti. Le informazioni promozionali e le intestazioni ripetute sono rimosse dalla pagina cliente per ampliare l'area del catalogo.

**Carrello e conferma:** il pannello laterale (e la barra mobile) restano un’anteprima: «Vai al riepilogo» apre la **pagina checkout** dedicata, non un popup (D27). Su computer riepilogo sticky a destra con totale e conferma sempre visibili; su telefono barra inferiore sticky. Sezioni distinte per ritiro, orario (ASAP o griglia orari, senza select nativo), nome, note facoltative e pagamento al ritiro. Non chiedere indirizzo né account. Mostrare chiaramente quando un prezzo o una disponibilità sono cambiati. Dopo la conferma, tracking con hero di conferma e numero di ritiro.

**Ordine (centro cliente):** pagina «I miei ordini» con schede In corso / Storico, non un elenco gestionale in popup. Ogni scheda attiva mostra prodotti, stato riconoscibile, totale e callout al ritiro; lo storico offre dettagli e «Ordina di nuovo». Il dettaglio mette in primo piano il **numero di ritiro giornaliero**, la timeline ricevuta → preparazione → pronto → ritirato, foto delle righe, personalizzazioni, stima (o ritardo) e scheda pagamento separata. Stati con tono proprio (blu, arancione, verde, neutro, rosso). Widget di tracking sul menù; banner di consenso per l’avviso sonoro al pronto. Una conferma di pagamento non equivale ad accettazione della cucina.

## Schermate cucina e proprietario

**Creazione menù:** il comando Aggiungi menù apre tre passaggi: Prodotto, Abbinamenti, Foto e riepilogo. La ricerca seleziona una ricetta esistente con la sua foto; bevande ricercabili e suddivise per tipo, selezioni riepilogate in etichette rimovibili e supplementi espliciti. Il riepilogo mostra cosa è ordinabile e permette di scegliere separatamente gli elementi della foto, con Non mostrare. Su computer e tablet l'anteprima è a lato; sul telefono è compatta sopra al contenuto. Navigazione e azioni restano raggiungibili mentre le scelte scorrono. Il supplemento del formato è mostrato con + e con il totale. Le bevande non vendute non ingombrano l'editor degli abbinamenti ma rimangono nella libreria generale per riattivarle.

**Cucina (D28):** board operativa a tre colonne (Nuovi, Preparazione, Pronti), con Programmati e Storico. Sidebar scura in modalità gestione; modalità KDS a schermo intero senza sidebar. Contatori compatti; totale economico in Gestione. Comande con timer rispetto al ritiro, personalizzazioni strutturate (esclusioni in rosso, extra in arancione), note cliente e progresso prodotti. L'azione primaria è grande e touch-friendly. Su telefono le colonne si impilano.

**Proprietario:** elenco prodotti con esaurito in un tocco, modifica prezzi e opzioni, orari e pausa. Il riepilogo del giorno è secondario rispetto agli ordini attivi; le modifiche amministrative non devono ingombrare il lavoro in cucina.

## Dialoghi e movimento

Il sistema condiviso è implementato in `webapp/app/ui/animated-dialog.tsx` e `modal.tsx`; gli stili effettivi della web app sono in `webapp/app/globals.css`. Il dialogo nativo contiene il focus, si chiude con Escape o sfondo, ripristina il focus all'apertura precedente e blocca lo scorrimento della pagina. Su desktop è centrato, su telefono sale dal basso. Il configuratore prodotto ha una variante a schermo intero.

L'editor separa Prodotto, Opzioni, Allergeni e Foto. Nel nuovo spazio di lavoro, intestazione, navigazione e comandi restano fermi mentre si scorre. La ricerca delle opzioni e i gruppi a icone rimangono raggiungibili durante la modifica. Una sola sezione è mostrata per volta; nomi e supplementi si modificano direttamente nelle righe e Dettagli raccoglie disponibilità, preselezioni, icone, allergeni, duplicazione ed eliminazione. L'anteprima laterale mostra le scelte di base e il loro totale; sul telefono si apre con Anteprima. Gli allergeni usano caselle leggibili e le foto hanno ricerca, filtri e caricamento. Il carrello mostra una sintesi delle varianti espandibile e mette in evidenza le rimozioni. Le informazioni del locale usano icone e approfondimenti espandibili.

I dialoghi entrano in 240 ms e si chiudono in un massimo di 180 ms. Se vengono chiusi durante l’apertura, la transizione riparte dalla posizione corrente. Le schede del menù, i contatori e le righe operative sono leggibili appena compaiono. I passaggi del configuratore mantengono una breve transizione direzionale e il totale cambia colore per 160 ms quando cambia l’importo. `prefers-reduced-motion: reduce` disattiva animazioni, transizioni e scorrimento animato.

Nel dettaglio del ritiro il nuovo punto della sequenza si evidenzia per 160 ms al cambio effettivo di stato. In cucina solo l’icona del richiamo si anima per 140 ms quando arriva una comanda da confermare. In Aggiungi menù il contenuto del passaggio entra nella direzione di avanzamento o ritorno in 200 ms.

Su telefono la barra di ricerca e categorie scorre sopra i prodotti usando `transform` e `opacity`. L’altezza dell’elenco resta stabile durante il movimento e i salti di categoria tengono conto della barra. Durante una ricerca i controlli restano visibili sopra i risultati. In una traccia Chrome a 390 px con CPU rallentata 4×, cinque cicli di scomparsa e ritorno hanno prodotto 10 ricalcoli del layout rispetto ai 59 della versione con altezza animata.

## Builder fotografico del menu

Il configuratore kebab cambia foto in base al formato. L’arrotolato usa `kebab_2.webp` come anteprima base e passa a `kebab_1.webp` quando è selezionato l’extra «Patatine dentro». Il panino usa `sandwich_2.webp` senza quell’extra e `sandwich_1.webp` quando le patatine sono dentro. Il box resta sulle foto dell’arrotolato. Le patatine a parte (piccole/medie/grandi, scatola o plastica) compaiono a destra dietro al kebab con la foto corrispondente. Le bevande (bibite 33/50 cl, Estathé, succo di arancia, acqua, ayran e birre) restano un accompagnamento separato, con le foto lattina/bottiglia del set demo; le stesse foto compaiono sulle schede della sezione Bevande. In Fritti le porzioni piccole, medie e grandi usano le foto a scatola. Sono foto illustrative, non del locale.

## Composizioni fotografiche per ogni prodotto

Le schede cliente, il configuratore e le miniature del carrello usano la stessa anteprima. La foto principale mantiene l'identità del prodotto (bibite e succo con la propria lattina o bottiglia, patatine con la porzione), con contorni e bevande separati che entrano nella composizione in base alle scelte. Pizza e menù pizza usano superfici bianche e grigio chiaro e immagini intere con `object-fit: contain`. Anche falafel, hamburger e prodotti con foto caricata dal locale possono comporre un menù senza usare l'immagine di un kebab. Gli extra aggiunti compaiono come piccole etichette con icona; le foto di base restano illustrative. Animazioni brevi all'aggiunta degli accompagnamenti e adattamento dello spazio, disattivati con movimento ridotto. Il configuratore conserva un'anteprima sopra alle scelte sul telefono.

## Verifica grafica

La vista **Gestione → Il mio menu** usa categorie a icone con etichette brevi e una libreria fotografica. La ricerca rimane disponibile insieme ai filtri Tutti i prodotti / Nel mio menù. Ogni scheda mostra foto, nome, prezzo e tre azioni: modifica, foto e aggiunta/rimozione con stato premuto accessibile. La spunta e il testo distinguono i prodotti nel menù; una categoria spenta resta riconoscibile. Il pulsante Prodotto tuo e la scheda finale aprono la creazione con nome e categoria. Su telefono le schede occupano una colonna e le categorie tre colonne. Gli allergeni da verificare e l'origine illustrativa delle foto restano visibili.

Controllare almeno larghezze di 360, 390, 768 e 1440 px, navigazione da tastiera, focus visibile e dialoghi accessibili. Nessuno scorrimento orizzontale nelle viste cliente. Provare nomi lunghi, molte varianti, importi elevati, carrello vuoto, esauriti e assenza di rete. Confrontare le viste con il concept per gerarchia, colore e leggibilità, senza riprodurre cornici di telefoni o testi promozionali dentro l'app.

## Gestione per attività (D32)

La sidebar ha cinque destinazioni: Panoramica, Ordini, Il mio menù, Clienti, Impostazioni. Le funzioni correlate hanno navigazione interna, sostituita su telefono da un selettore di sezione. La panoramica apre con il servizio corrente e azioni rapide. Le promozioni separano sconto, periodo e condizioni, con riepilogo; la fedeltà ha un’anteprima del premio e i programmi spenti mantengono i campi nascosti. I pagamenti iniziano dal ritiro; ricerca dei fornitori, confronto e carte/wallet sono approfondimenti. Una sola barra Salva tutto appare quando serve, conserva la bozza tra sezioni e permette di annullare. Ricerca e criteri in docs/23-ricerca-ux-gestione.md.

## Ordini da telefono (D33)

Una coda compatta sostituisce le colonne sotto 720 px. Numero, stato, quantità, ritiro e attesa sono leggibili; note ed esclusioni restano visibili nella sintesi. Filtri persistenti e ricerca apribile; il dettaglio mantiene il contesto di ritorno. Per quantità è facoltativo e separa ricette e note. La checklist del sacchetto rimane nella comanda. Riferimenti e collaudo in docs/25-ricerca-ordini-mobile.md e docs/26-verifica-ordini-mobile.md.
