# Stile e interfacce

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

**Home e menu:** marchio in alto, apertura e ritiro, fotografia principale e tab categorie sticky (telefono e computer). All’apertura si mostra la prima categoria attiva (di solito Panini e arrotolati), non l’intero catalogo; «Tutto il menu» resta disponibile. Le etichette distinguono panini/arrotolati dai **Piatti alla griglia**. Schede in una colonna sui telefoni più piccoli; griglia e riepilogo carrello su desktop. Hero e striscia servizi più compatti sul telefono così il menu entra prima in vista. Le pizze usano uno stage chiaro a pieno quadro: la foto resta intera (`object-fit: contain`), con ingredienti brevi sotto il nome.

**Prodotto:** foto ampia e passaggi formato, ingredienti e completamento con contorno e bevanda, quando previsti. Le scelte sono schede con icone SVG, etichetta, supplemento e spunta. Su mobile il configuratore occupa lo schermo e mantiene totale, quantità e azione nella barra inferiore. Gli allergeni restano consultabili prima della conferma, anche per le opzioni.

**Carrello e conferma:** righe modificabili, ritiro, nome, recapito quando necessario e metodo di pagamento. Non chiedere indirizzo per un ordine da ritirare. Mostrare chiaramente quando un prezzo o una disponibilità sono cambiati.

**Ordine:** codice grande, ricevuto, in preparazione, pronto e consegnato; stima del ritiro e dettaglio varianti. Una conferma di pagamento non equivale ad accettazione della cucina. Il concept mostra “Pagato”: nell'app questa indicazione apparirà solo dopo una conferma affidabile del pagamento.

## Schermate cucina e proprietario

**Cucina:** navigazione laterale scura su tablet e PC, area ordini chiara. Ogni scheda mostra numero, ora, ritiro, stato, righe e varianti. L'azione successiva ha un pulsante grande. Le note “senza cipolla” devono risaltare almeno quanto il nome del prodotto. Il layout passa a una colonna su telefono.

**Proprietario:** elenco prodotti con esaurito in un tocco, modifica prezzi e opzioni, orari e pausa. Il riepilogo del giorno è secondario rispetto agli ordini attivi; le modifiche amministrative non devono ingombrare il lavoro in cucina.

## Dialoghi e movimento

Il sistema condiviso è implementato in `webapp/app/ui/animated-dialog.tsx` e `modal.tsx`; gli stili effettivi della web app sono in `webapp/app/globals.css`. Il dialogo nativo contiene il focus, si chiude con Escape o sfondo, ripristina il focus all'apertura precedente e blocca lo scorrimento della pagina. Su desktop è centrato, su telefono sale dal basso. Il configuratore prodotto ha una variante a schermo intero.

L'editor separa Prodotto, Opzioni, Allergeni e Foto. Nel nuovo spazio di lavoro, intestazione, navigazione e comandi restano fermi mentre si scorre. La ricerca delle opzioni e i gruppi a icone rimangono raggiungibili durante la modifica. Una sola sezione è mostrata per volta; nomi e supplementi si modificano direttamente nelle righe e Dettagli raccoglie disponibilità, preselezioni, icone, allergeni, duplicazione ed eliminazione. L'anteprima laterale mostra le scelte di base e il loro totale; sul telefono si apre con Anteprima. Gli allergeni usano caselle leggibili e le foto hanno ricerca, filtri e caricamento. Il carrello mostra una sintesi delle varianti espandibile e mette in evidenza le rimozioni. Le informazioni del locale usano icone e approfondimenti espandibili.

Entrata dei dialoghi 350–360 ms, uscita 190 ms; passaggi, selezioni, prezzi, badge e schede hanno transizioni brevi. Il movimento non è necessario per capire uno stato. `prefers-reduced-motion: reduce` disattiva animazioni, transizioni e scorrimento animato. Nessun carosello automatico o animazione decorativa continua.

## Builder fotografico del menu

Il configuratore kebab cambia foto in base al formato. L’arrotolato usa `kebab_2.webp` come anteprima base e passa a `kebab_1.webp` quando è selezionato l’extra «Patatine dentro». Il panino usa `sandwich_2.webp` senza quell’extra e `sandwich_1.webp` quando le patatine sono dentro. Il box resta sulle foto dell’arrotolato. Le patatine a parte (piccole/medie/grandi, scatola o plastica) compaiono a destra dietro al kebab con la foto corrispondente. Le bevande (bibite 33/50 cl, Estathé, succo di arancia, acqua, ayran e birre) restano un accompagnamento separato, con le foto lattina/bottiglia del set demo; le stesse foto compaiono sulle schede della sezione Bevande. In Fritti le porzioni piccole, medie e grandi usano le foto a scatola. Sono foto illustrative, non del locale.

## Composizioni fotografiche per ogni prodotto

Le schede cliente, il configuratore e le miniature del carrello usano la stessa anteprima. La foto principale mantiene l'identità del prodotto (bibite e succo con la propria lattina o bottiglia, patatine con la porzione), con contorni e bevande separati che entrano nella composizione in base alle scelte. Pizza e menù pizza usano superfici bianche e grigio chiaro e immagini intere con `object-fit: contain`. Anche falafel, hamburger e prodotti con foto caricata dal locale possono comporre un menù senza usare l'immagine di un kebab. Gli extra aggiunti compaiono come piccole etichette con icona; le foto di base restano illustrative. Animazioni brevi all'aggiunta degli accompagnamenti e adattamento dello spazio, disattivati con movimento ridotto. Il configuratore conserva un'anteprima sopra alle scelte sul telefono.

## Verifica grafica

La vista **Gestione → Il mio menu** usa categorie a icone con etichette brevi e una libreria fotografica. La ricerca rimane disponibile insieme ai filtri Tutti i prodotti / Nel mio menù. Ogni scheda mostra foto, nome, prezzo e tre azioni: modifica, foto e aggiunta/rimozione con stato premuto accessibile. La spunta e il testo distinguono i prodotti nel menù; una categoria spenta resta riconoscibile. Il pulsante Prodotto tuo e la scheda finale aprono la creazione con nome e categoria. Su telefono le schede occupano una colonna e le categorie tre colonne. Gli allergeni da verificare e l'origine illustrativa delle foto restano visibili.

Controllare almeno larghezze di 360, 390, 768 e 1440 px, navigazione da tastiera, focus visibile e dialoghi accessibili. Nessuno scorrimento orizzontale nelle viste cliente. Provare nomi lunghi, molte varianti, importi elevati, carrello vuoto, esauriti e assenza di rete. Confrontare le viste con il concept per gerarchia, colore e leggibilità, senza riprodurre cornici di telefoni o testi promozionali dentro l'app.
