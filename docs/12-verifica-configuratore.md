# Configuratore e menù facoltativo — 28 novembre 2026

Attività BLD-003, collaudo locale sull'anteprima esistente `http://127.0.0.1:5173/`. Riferimenti: schermate mobile e desktop fornite dall'utente, più correzioni su distanza degli elementi, proporzioni dell'acqua e stabilità della foto dopo la scelta degli extra.

## Risultati verificati

| Caso | Esito |
| --- | --- |
| Fotografia comune | Kebab, pizza, falafel e piatti condividono la stessa composizione nelle schede, nell'editor, nel configuratore e nel carrello. Nessun comando Apri |
| Succo e acqua | Selezione nel menù kebab verificata: bottiglie intere nella composizione e nelle miniature. Riquadro miniatura di 88 px su telefono con immagine di 88 px e `object-fit: contain`; corretto il precedente dimensionamento intrinseco che tagliava l'immagine |
| Posizione bottiglia | Acqua rialzata e spostata dietro agli accompagnamenti: il fondo non spunta sotto al panino. Composizione raccolta, senza separazione tra patatine, prodotto e bevanda |
| Extra stabili | A 390 px le coordinate dell'immagine della Pizza Kebap prima e dopo Insalata, Cipolla, Salsa bianca e Patatine coincidono. Nessuna etichetta inserita nell'area della foto. Verificato anche Formaggio nel menù kebab |
| Configuratore responsive | 360 × 800, 390 × 844, 768 × 1024 e 1440 × 900: immagini dentro la cornice, footer dentro il dialogo e comandi raggiungibili. Larghezze di contenuto e scorrimento coincidono; a 768 px il pannello misura 439 px, la sua area scorrevole 429 px, senza overflow orizzontale |
| Spazio del catalogo | Slogan e fasce promozionali rimossi. A 1024 × 650 px l'area prodotti misura 445 px e la prima fila di pizze è intera; a 390 px sono visibili tre schede pizza complete |
| Ingredienti del piatto | Piatto Kebap: insalata, pomodoro, cipolla, cavolo rosso, cetriolo e salse selezionabili. Cipolla e cavolo rosso conservati nel carrello. Pizza Kebap: verdure fresche, cavolo rosso, salsa bianca e altri extra configurabili |
| Decisione del gestore | Interruttore Consenti menù verificato sia sulla scheda in Gestione sia nell'editor Prodotto. Attivazione su Piatto Kebap, Salva modifiche, ricarica: compare il passaggio Abbinamenti sullo stesso prodotto |
| Prodotto singolo | Piatto Kebap con Cipolla e Cavolo rosso: No grazie selezionato per entrambi gli abbinamenti; aggiunta al carrello a 1200 centesimi |
| Abbinamenti scelti | Modifica della stessa riga con patatine medie in plastica e succo: 1800 centesimi, coerenti con 1200 + 350 + 250. Nessun ordine inviato. Riga rimossa al termine |
| Pizza Prosciutto | Primo passaggio con i soli extra previsti; Continua porta a contorno e bevanda, entrambi su No grazie. Totale 650 centesimi, uguale al prezzo base |
| Disattivazione | Consenti menù del piatto ripristinato a non consentito e salvato. Cliente: nessun pulsante Abbinamenti e aggiunta diretta dopo gli ingredienti. Scelte e supplementi rimangono memorizzati |
| Editor mobile | A 390 px: interruttore attivabile, Ripristina riporta lo stato iniziale; navigazione, applicazione e chiusura restano raggiungibili |

Le dimensioni sono viewport simulati nel browser, non prove su dispositivi fisici. Le foto sono illustrative: la selezione delle verdure e degli extra non genera nuove fotografie della ricetta.

## Controlli

- TypeScript senza errori.
- `npm test`: 62 test riusciti. Nuovi controlli su permesso del gestore, doppio No grazie, prezzi sullo stesso prodotto, rifiuto server degli abbinamenti disabilitati, persistenza, prodotti liberi, confezioni, disponibilità e migrazione del catalogo 14.
- Build Vinext con Node x64 portatile e dipendenze locali riuscita.
- `npm run verifica`: piano verificato.

La conferma e il pagamento restano dimostrativi. Non sono state eseguite pubblicazioni, transazioni o nuove integrazioni. Le API continuano a verificare l'identità del proprietario e a ricalcolare prezzi e scelte sul server.
