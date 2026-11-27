# Verifica del rifacimento grafico

Data: 25 novembre 2026. Attività DES-002. Ambiente: anteprima locale della demo, dati di prova in D1 sul PC. Nessuna pubblicazione o pagamento reale.

## Cambiamenti consegnati

- Sistema grafico comune bianco, grigio chiaro e arancione; navigazione staff scura.
- Icone SVG per categorie, pollo, vitello, ingredienti, formati e contorni. La scansione dei sorgenti applicativi non rileva emoji.
- Configuratore con fotografia e tre passaggi visuali, opzioni selezionabili, totale e azione sempre raggiungibili su telefono.
- Dialoghi condivisi con apertura e chiusura animate, sfondo sfocato, focus contenuto, chiusura con Escape e ritorno del focus.
- Carrello con fotografia, varianti espandibili, rimozioni evidenziate, quantità, modifica e ritiro.
- Editor a quattro schede: Prodotto, Opzioni, Allergeni, Foto. Gruppi espandibili e caselle per gli allergeni anche delle singole opzioni.
- Cucina, gestione categorie, impostazioni locale, ricerca Torino, nuovi prodotti, rifiuto, storico e stato ordine seguono lo stesso sistema grafico.
- Informazioni del locale in schede e approfondimenti espandibili; crediti fotografici conservati.
- Animazioni di schede, selezioni, prezzi, badge, notifiche e passaggi. La regola CSS per movimento ridotto le disattiva; la preferenza del sistema operativo non è stata cambiata durante il collaudo.

## Risultati osservati nel browser

| Caso | Risultato |
| --- | --- |
| Cliente a 360 e 390 px | Navigazione, categorie e griglia leggibili; nessun overflow orizzontale della pagina |
| Tablet a 768 px | Larghezza documento entro il viewport; carrello accessibile dalla barra mobile |
| Desktop a 1440 px | Configuratore centrato con fotografia laterale, passaggi e azione nel pannello destro |
| Configuratore a 390 px | Formato, ingredienti e completamento selezionabili; area interna scorrevole e totale visibile |
| Ordine completo | Grande, pollo, senza cipolla, formaggio, patatine grandi e Coca-Cola: 1.550 centesimi sia nel carrello sia in cucina |
| Conferma | Ordine sintetico A71764 creato; pagina Ricevuto mostrata e accesso alla cucina funzionante |
| Cucina | Ordine A71764 leggibile con canale Online e rimozione evidenziata; accettazione passa a In preparazione |
| Escape | Dialogo prodotto chiuso, scorrimento del documento ripristinato e focus restituito alla scheda del prodotto |
| Editor a 360 e 390 px | Campi e azione raggiungibili; quattro schede, gruppi, allergeni e galleria visualizzati senza overflow |
| Nuovo prodotto e rifiuto | Dialoghi visualizzati e annullati; nessun prodotto o rifiuto salvato durante questo controllo |
| Locale, ricerca e crediti | Impostazioni, ricerca, informazioni espandibili e galleria crediti visualizzate; 34 link di fonte/licenza conservati per 17 immagini |

Le larghezze sono state verificate con viewport del browser sul PC, non su dispositivi fisici. Il caricamento di nuove foto non è stato ripetuto in questo collaudo grafico. Le viste della demo condividono l'identità del proprietario; questa prova non certifica ruoli staff separati o produzione multi locale.

## Controlli automatici

- `npm run typecheck` in `webapp`: riuscito.
- `npm test` in `webapp`: 16 test riusciti, zero fallimenti; prezzi, quantità, opzioni, categorie, allergeni, disponibilità e transizioni.
- Build tramite helper ufficiale Sites con Node x64: riuscita, route `/`, `/api/photos`, `/api/studio` generate.
- `npm run verifica` dalla radice: riuscito, 23 attività, 5 milestone, 23 link locali e fixture da 650 centesimi coerenti.

Il collaudo completo di QA-001 e i requisiti del pilota restano attività distinte. Questo registro documenta la grafica e la regressione del percorso usato, non una certificazione di tutte le integrazioni.

## Aggiornamento navigazione menu (27 novembre 2026)

Ritocco UX post DES-002 (decisione D21): all’apertura il cliente vede la prima categoria attiva invece di «Tutto il menu»; le tab categorie restano sticky su telefono e computer; `plates` si chiama «Piatti alla griglia»; Falafel → Panino Falafel e Misto → Kebap Misto via catalogo v12 se non personalizzati; hero più compatto e griglia a una colonna sotto 650 px. Controlli: `npm test` in `webapp` (51 test) e `npm run verifica` dalla radice.
