# Verifica del catalogo configurabile

25 novembre 2026 · CAT-001 · demo locale, dati sintetici.

## Comportamenti verificati

- Creato dall'interfaccia un prodotto libero “Prova configurazione locale” con due formati: Normale a prezzo base 600 centesimi e Maxi con supplemento 250 centesimi. Dopo salvataggio e ricarica il cliente vede esattamente queste due misure, senza Piccolo o Medio; scegliendo Maxi il totale è 850 centesimi.
- Impostato Formato unico sullo stesso prodotto. Aggiunti un gruppo Carne con la sola opzione “Kebab della casa”, le verdure “Cipolla rossa” e “Mais dolce”, con icone scelte dal gestore, e Formaggio negli extra. La carne unica compare nella ricetta senza selettore. Non appare il passaggio Formato.
- Impostato un supplemento per Formaggio e poi usato “Rendi tutti gli extra gratuiti”. Dopo il salvataggio e la ricarica il formaggio non modifica il prezzo e conserva l'allergene Latte, inserito esplicitamente nella scheda dell'opzione.
- Confermato l'ordine sintetico A0B830 a 600 centesimi. In cucina compaiono esattamente Kebab della casa, Cipolla rossa, Mais dolce e Formaggio. Pagamento separato, al ritiro e non incassato.
- Disattivata la sezione Extra, salvato e ricaricato: il cliente vede soltanto la carne fissa e le due verdure. Le sezioni disattivate non vengono ripristinate dai modelli.
- Editor controllato a 360 px: aggiunta di una verdura con il pulsante, campi e icone accessibili; larghezza pagina 360 px e pannello senza overflow. La verdura aggiunta durante questo solo controllo visivo è stata annullata.
- Il prodotto di prova è stato disattivato al termine, mantenendo la sua configurazione e il relativo ordine sintetico come evidenza. Gli altri prodotti del menu non sono stati riconfigurati.

La prova ha inoltre individuato e corretto una sovrapposizione tra il contenuto esteso dell'editor e il pulsante Applica: ora scorre il pannello interno, mentre intestazione, schede e azione restano fuori dall'area scorrevole.

## Controlli automatici

TypeScript riuscito. I 28 test correnti sono riusciti: 24 di dominio, inclusi otto nuovi scenari del catalogo, e quattro dell'anteprima visiva. Coprono formati liberi, ricetta fissa, nuove verdure, extra gratuiti, allergeni, prodotti liberi, persistenza della configurazione, migrazione dei cataloghi precedenti, limiti, identificatori duplicati, icone estranee e prezzi minimi.

Build tramite helper ufficiale Sites con Node x64 riuscita. Verifica del piano riuscita: 25 attività, 5 milestone, 24 link locali e fixture da 650 centesimi coerenti. Il primo tentativo di build ha rilevato dipendenze native Windows incomplete; il controllo è stato ripetuto con esito positivo dopo il ripristino del runtime. Nessuna pubblicazione o integrazione con locali reali è stata eseguita per questa attività.
