# Verifica del menù cliente — 28 novembre 2026

Attività DES-003. Collaudo sull'anteprima locale esistente a `http://127.0.0.1:5173/`, con dati dimostrativi già configurati. Nessun ordine trasmesso, pagamento o modifica alle impostazioni del locale.

## Comportamento verificato nel browser

| Caso | Risultato |
| --- | --- |
| Menù completo | Tutte le sezioni presenti nella stessa area di scorrimento, dall'apertura. Il catalogo configurato contiene 56 prodotti; nessun filtro implicito sulla prima categoria |
| Salto a Dolci | Clic dalla sidebar desktop e dal selettore mobile: intestazione Dolci a circa 12 px dall'inizio dell'area prodotti; categoria corrente aggiornata |
| Indice sincronizzato | Scorrimento da tastiera fino in fondo: Bevande diventa attiva. A 1024 × 650 px la sidebar si sposta di 376 px e mantiene il pulsante Bevande dentro la propria area visibile |
| Ordine categorie | Farinate e focacce dopo Pizze, prima di Piatti, Fritti, Dolci e Bevande nel catalogo configurato |
| Piatti | Un'unica destinazione con Piatto Kebap e Piatto Falafel; sottogruppi Carne e grigliate e Piatti vegetariani |
| Ricerca globale | «falafel» riunisce Panino Falafel, Menù Falafel e Piatto Falafel senza intestazioni e spazi tra categorie; «farinata» trova la voce specifica |
| Ricerca senza risultati | «xyz inesistente» mostra Nessun piatto trovato e consente di cancellare la ricerca |
| Telefono | Sidebar assente; foto e contenuti a piena larghezza, selettore categorie in dialogo a due colonne, categoria corrente visibile durante lo scorrimento |
| Configuratore e carrello | A 360 px: Farinata aggiunta a 350 centesimi; Modifica, quantità 2, Aggiorna: unica riga a 700 centesimi e barra ordine con 2 prodotti. Riga rimossa al termine della prova |
| Spazio del carrello | A 360 × 800 px la fine del menù è a 722 px e la barra carrello comincia a 737 px: non copre i prodotti |
| Tastiera | Area prodotti focalizzabile; End raggiunge il fondo e aggiorna l'indice. Escape chiude il selettore e restituisce il focus al comando categorie |
| Responsive | Viewport 360 × 800, 390 × 844, 768 × 1024, 1440 × 960: larghezza e altezza del documento pari al viewport, senza scorrimento orizzontale o scorrimento esterno della pagina |

Le misure sono viewport simulati nel browser, non prove su dispositivi fisici. Movimento ridotto: controllati i rami `matchMedia` per i salti e l'auto-scorrimento dell'indice, più le regole CSS che disattivano animazioni e transizioni; non modificata la preferenza del sistema operativo.

## Controlli automatici

TypeScript senza errori. 57 test riusciti: inclusi sei nuovi casi per ordine delle sezioni, raggruppamento dei piatti, ricerca globale, accenti e parole parziali, disponibilità e nomi personalizzati. La modifica del nome pubblico Piatti aggiorna il relativo controllo del catalogo; nessuna migrazione o modifica ai prezzi. Build Vinext con Node x64 portatile e dipendenze esistenti; controllo del piano con `npm run verifica`.

## File principali

- `webapp/app/customer-menu.tsx`: menù continuo, indice sincronizzato, ricerca e selettore mobile.
- `webapp/app/customer-menu.css`: layout a pannelli su tablet/computer e disposizione dedicata al telefono.
- `webapp/lib/customer-menu.ts`: ordine delle sezioni e ricerca sul catalogo disponibile del locale.
- `webapp/app/menu-sections.tsx`: griglia fotografica condivisa tra sezioni e risultati.

La demo rimane locale, con ruoli simulati e pagamento al ritiro dimostrativo. Le verifiche non sostituiscono il collaudo del pilota previsto da QA-001.
