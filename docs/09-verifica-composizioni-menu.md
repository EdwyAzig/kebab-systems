# Verifica composizioni fotografiche del menù

Attività BLD-002, 27 novembre 2026. Demo locale; nessuna nuova integrazione, installazione o pubblicazione.

## Comportamento

Schede cliente, configuratore e carrello condividono la foto del prodotto e gli accompagnamenti derivati dalle selezioni. Il prodotto è in primo piano, la bibita dietro e le patatine sulla destra, secondo il riferimento in `assets/references/menu-composition-reference.png`. La posizione della foto principale è centrata verticalmente anche quando l'immagine è larga, così falafel e pizza restano uniti agli accompagnamenti. Nei riquadri kebab un margine interno dell'8% mantiene l'intera composizione dentro la cornice.

Le pizze sono intere su fondo chiaro. Foto del locale conservate anche scegliendo il pane. Gli extra hanno icona e nome; la fotografia base resta illustrativa.

## Controlli

- TypeScript e 42 test riusciti: cinque nuovi test coprono pizza singola e menù, cambio e rimozione accompagnamenti, prezzi, falafel e hamburger, foto caricate e opzioni disattivate.
- Browser: Menù Pizza Margherita con patatine e Coca-Cola da 8 euro; cambio a Fanta 50 cl da 8,50 euro e miniatura coerente nel carrello. Modifica della stessa riga a Coca-Cola Zero 33 cl, totale 8 euro.
- Pizza Diavola: aggiunta Olive, patatine medie e Coca-Cola, totale 13,50 euro; rimozione di contorno e bibita verificata nell'anteprima.
- Falafel: foto distinta dall'arrotolato kebab, cambio al panino falafel verificato; hamburger con foto propria.
- Configuratore a 360, 390, 768 e 1440 px senza overflow orizzontale; immagini contenute con `object-fit: contain`.
- Menù Kebap: fotografie di prodotto, bibita e patatine tutte entro il rettangolo della foto della scheda alle quattro larghezze.
- Gli ordini e i pagamenti non sono stati modificati; carrello di collaudo svuotato.

## Immagini derivate

Strumento integrato imagegen, modalità modifica con sfondo trasparente. File PNG con canale alfa verificato, originali JPG e attribuzioni conservati. File usati dal progetto:

- `webapp/public/food/burger-cutout.png`
- `webapp/public/food/pizza-cutout.png`
- `webapp/public/food/pide-cutout.png`

Le relative fonti e le modifiche sono riportate in `webapp/data/credits.json`. Le fotografie caricate dal gestore non vengono modificate.

### Prompt usati

**burger**

Use case: background-extraction. Edit target: the supplied photograph. Isolate ONLY the complete single hamburger in the foreground, retaining its bun, patty, cheese, lettuce, tomato, exact ingredients, realistic textures, colors and original camera angle. Remove the plate, table, background and the second hamburger. Produce one tightly framed, centered food cutout with a real transparent alpha background and a small 6 percent clear margin. Do not add text, props, side dishes or new ingredients. This cutout will be layered with separate fries and drink images in a web menu.

**pizza**

Use case: background-extraction. Edit target: supplied photograph. Extract only the whole pizza, removing all parchment, wooden board, tabletop, kitchen, utensils and background. Preserve the same complete crust, topping, perspective, realistic color and texture. Center the entire pizza as a tightly framed product cutout on a real transparent alpha background, with a small 6 percent clear margin. No plate, props, text or additional food. For layering as a web menu product image.

**pide**

Use case: background-extraction. Edit target: supplied photograph. Isolate the cheese pide pieces together as a single group, keeping their cheese, crust, arrangement, photographic lighting, angle and natural appearance. Remove the plate, onion, red pepper, table and all background. Deliver a tightly framed centered product cutout with a real transparent alpha background and a small 6 percent clear margin. No extra toppings, plate, props or text. For a web menu assembled from separate food, fries and drink images.

