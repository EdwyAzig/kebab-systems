# Verifica editor prodotto

Attività CAT-003, 27 novembre 2026. Demo locale con dati sintetici; dipendenze già collegate da Download, nessuna installazione.

## Interfaccia

Nuovo spazio di lavoro in `webapp/app/product-editor-workspace.tsx`, `option-workbench.tsx` e `product-editor.css`. I moduli di ingresso precedenti rimangono compatibili. Navigazione e footer fissi, anteprima laterale su desktop e facoltativa su telefono. Le sezioni rimangono montate, così ricerca e gruppo selezionato sopravvivono al cambio di scheda. Ricerca e selettore dei gruppi seguono lo scorrimento delle opzioni. Ogni scelta espone subito nome e supplemento; gli altri strumenti sono nei dettagli.

## Casi verificati nel browser

| Caso | Esito |
| --- | --- |
| Ricerca cipolla nel Kebap | Apertura automatica di Verdure e sola riga corrispondente |
| Nome e supplemento | Cipolla rossa e 0,50 euro modificabili senza aprire dettagli |
| Duplicazione e ripristino | Copia con identificatore nuovo; Ripristina recupera la scheda precedente |
| Navigazione tra Opzioni e Foto | Modifiche e gruppo selezionato conservati |
| Sezioni nuove | Verdure e Extra aggiunte a una voce sintetica senza opzioni |
| Validazione | Supplemento negativo in Verdure blocca Applica; il valore 0,50 lo riabilita |
| Totale anteprima | Voce da 7,50 euro con scelta di base da 0,50 mostra 8 euro |
| Icona e allergeni opzione | Icona Mais e allergene Latte salvati sulla scelta sintetica |
| Riordino | Extra spostato prima di Verdure e ordine conservato alla ricarica |
| Foto | Ricerca Diavola, selezione libreria e caricamento PNG nell'archivio privato riusciti |
| Verifica allergeni | Indicazione verificata aggiornata nell'anteprima e conservata dopo ricarica |
| Tastiera | Ctrl+Invio applica la scheda; Escape chiude e ripristina il focus sull'apertura |
| Salvataggio | Applicazione alla bozza, Salva modifiche del menù e ricarica: dati conservati |
| 360 / 390 / 768 / 1440 px | Nessun overflow orizzontale; footer entro la finestra a tutte le larghezze |
| Telefono | Modifica a schermo intero, anteprima apribile e pulsante Applica sempre raggiungibile |

Le modifiche persistenti del collaudo riguardano soltanto **Pizza prova del gestore**, che resta disattivata. Le modifiche provate sul Kebap sono state ripristinate prima della chiusura. Nessun ordine o pagamento creato.

## Controlli automatici

TypeScript, 43 test esistenti, build Vinext e verifica del piano riusciti. Il collaudo usa soltanto le dipendenze già collegate da Download.
