# Verifica del profilo su telefono

2 dicembre 2026. Intervento sulla schermata indicata dall’utente: saluto, avviso demo, navigazione e riepilogo del profilo.

## Cambiamenti

- Su telefono un selettore nativo etichettato **Sezione del profilo** sostituisce le schede orizzontali. Tutte le destinazioni attive sono selezionabili senza una barra da trascinare. Tablet e computer mantengono le schede.
- Margine di 16 px, spazi verticali ridotti, saluto compatto e indicatori Ordini, Preferiti e Buoni con numeri e icone leggibili.
- Avviso **Stai usando un profilo di prova** sempre visibile, con spiegazione espandibile tramite un controllo nativo accessibile anche da tastiera.
- Schede, stati vuoti e pulsanti ridimensionati. Storico con importo e data ordinati, preferiti con azioni separate e portafoglio a colonna singola.

Restano gli stessi programmi facoltativi, dati, API e controlli server. Nessun aggiornamento dei dati della demo principale necessario per provare le modifiche grafiche.

## Prove effettuate

Profilo principale con cinque sezioni, a 320, 360, 390, 440, 768 e 1440 px: **30 combinazioni**. La larghezza della pagina rimane entro il viewport. Su telefono il selettore è visibile e le schede sono nascoste; sugli schermi ampi avviene il contrario.

Archivio QA separato con due ordini, un preferito, cinque buoni e nove inviti: altre **24 combinazioni**, con tutte le sei sezioni a 320, 390, 768 e 1440 px. Nessun allargamento della pagina; prezzo e azioni del preferito raggiungibili, storico e portafoglio leggibili, inviti inclusi nel selettore. Nessun errore della console osservato. Sono stati letti i dati sintetici già presenti, senza modificarli.

Verificati da tastiera il cambio sezione con freccia/Invio e l’espansione dell’avviso demo con Invio. Il passaggio alle altre sezioni e il ritorno alla Panoramica mantengono il comportamento previsto. I campi restano a 16 px e il selettore è alto 50 px.

TypeScript e lint del componente senza errori; build finale riuscita. Piano verificato con `npm run verifica`. Il controllo riguarda il browser a dimensioni mobili, non un collaudo su telefoni fisici.
