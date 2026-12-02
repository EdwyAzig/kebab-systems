# Ricerca: ordini e cucina da telefono
Data: 2 dicembre 2026. DES-010. Ricerca documentale su fonti ufficiali; non prova pratica di account commerciali.

## Criterio di progetto
Il telefono è una postazione per gestire una coda, non un tablet rimpicciolito. Con quindici comande servono numero e ritiro riconoscibili, contatori raggiungibili durante lo scorrimento e dettaglio completo senza perdere il punto della lista. Le scelte applicate sotto sono nostre; le fonti descrivono prodotti e vincoli propri, che possono cambiare per paese e piano.

## Evidenze osservate
1. [Toast Now](https://support.toasttab.com/en/article/Get-Started-with-the-Toast-Now-App) propone controlli rapidi e accesso ai dettagli sul telefono. [Square KDS](https://squareup.com/help/us/en/article/8168-prioritize-orders-with-square-kds) riguarda invece tablet Android. Non emerge una prova che tre colonne ridotte siano un buon modello per smartphone.
2. [Lightspeed L-Series: navigazione cucina](https://resto-support.lightspeedhq.com/hc/en-us/articles/360038229134-Navigating-the-Kitchen-display) documenta conteggi e filtri per stato, navigazione quando i ticket non entrano e ordinamento dei ritiri per orario. La struttura dà orientamento a code estese.
3. [Toast: ordinamento KDS](https://doc.toasttab.com/doc/platformguide/platformKitchenKdsSortAndFilter.html) distingue anzianità dell’invio e scadenza prevista. Sono due criteri operativi diversi. Nel progetto il default rimane il ritiro più vicino, con alternativa per ricezione.
4. [Square: avvisi Order Manager](https://squareup.com/help/us/en/article/8322-set-up-order-manager-on-your-point-of-sale) descrive avvisi configurabili e apertura diretta dell’ordine. La nostra applicazione usa un richiamo persistente nella pagina; non sostituisce una notifica push.
5. [Toast: totali per produzione](https://doc.toasttab.com/doc/platformguide/adminReportingTotalsKDS.html) distingue totali di articoli e ingredienti. La vista aggregata è alternativa ai ticket e riguarda ciò che è stato inviato in cucina.
6. [Toast All Day View](https://support.toasttab.com/en/article/KDS-All-Day-1493055871075) consente gruppi per articolo e varianti e permette di disattivare la funzione. Questo sostiene una vista per quantità facoltativa, con ambito esplicito.
7. [Square: identici e priorità](https://squareup.com/help/us/en/article/8168-prioritize-orders-with-square-kds) combina articoli identici con modifiche identiche. Il nome da solo non descrive una preparazione.
8. [Lightspeed KDS 2.0](https://k-series-support.lightspeedhq.com/hc/en-us/articles/22708154090267-Using-the-Kitchen-Display-System-2-0) descrive lista articoli, quantità e istruzioni, dettagli espandibili, informazioni su note e allergeni e annullamento di passaggi. Un’allergia dichiarata dal cliente non equivale all’elenco degli allergeni presenti nel catalogo.
9. [Toast: expediter](https://doc.toasttab.com/doc/platformguide/adminUsingExpo.html) separa l’avanzamento della produzione dal controllo finale dell’ordine. Nel nostro flusso, preparare righe insieme non deve segnare automaticamente la comanda pronta.
10. [Deliverect: schermata cucina](https://help.deliverect.com/en/articles/7979522-deliverect-kds-using-the-kitchen-screen) documenta layout, filtri per stato e distinzioni temporali. [FAQ ordini Deliverect](https://help.deliverect.com/en/articles/8596419-orders-faqs) distingue notifiche e funzioni che richiedono l’app in primo piano: ricezione di un avviso e presa in carico non sono equivalenti.

## Scelte implementate
Su telefono: una coda a colonna singola, riepiloghi compatti, dettaglio in dialogo, filtri persistenti e ricerca apribile. Numero, stato, quantità, ritiro e attesa restano riconoscibili; esclusioni e note sono visibili già nella sintesi. La chiusura del dettaglio torna al punto della coda. Sul computer rimane la board a stati.

I richiami derivano dai timestamp persistenti: nuovo ordine da accettare dopo due minuti, ritiro superato, preparazione più lunga del tempo indicativo o pronto in attesa di ritiro da dieci minuti. Gli ordini programmati per più avanti sono esclusi. Le soglie sono scelte del progetto, non standard ricavati dai concorrenti. Nessuna comanda cambia stato da sola. Il suono degli arrivi richiede attivazione; i richiami richiedono la schermata aperta e non promettono funzionamento a telefono bloccato.

Per quantità è disattivato inizialmente e configurabile in Impostazioni → Cucina. Somma solo righe non preparate di ordini accettati. Prodotto, nome della ricetta fotografata, selezioni, etichette delle varianti, esclusioni e informazioni sugli allergeni devono coincidere. Qualsiasi nota libera mantiene la riga nella propria comanda. I gruppi mostrano i numeri degli ordini destinatari e danno precedenza al ritiro più vicino.

Segna preparati usa gli aggiornamenti esistenti dei singoli ordini con controllo versione sul server. L’operazione su più comande non è atomica: se una cambia nel frattempo, il flusso si ferma, dichiara gli aggiornamenti già riusciti e ricarica. Le righe completate escono dal gruppo e non vengono ricontate. Confezionamento, pronto e pagamento restano separati.

La separazione fra demo e gestionale completo e le ulteriori modifiche del menù sono rinviate, come indicato nell’ultima richiesta. Il motore comune rimane configurabile per locale.

## Collaudo
Usare quindici comande sintetiche nel database QA separato. Verificare 360/390/768/1440 px, filtri da fondo coda, ritorno dal dettaglio, note lunghe, varianti quasi uguali, aggiornamento di tre righe su tre ordini, confezionamento e annullamento. Esiti nel [collaudo mobile](26-verifica-ordini-mobile.md).
