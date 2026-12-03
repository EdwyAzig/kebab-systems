# REBITES Demo, collaboratori e mappa

Verifica del 3 dicembre 2026. Decisioni D40–D41, attività DES-014. Anteprima locale: `http://127.0.0.1:5173/demo?area=collabora`.

## Percorso disponibile

Il menu **DEMO** della barra superiore raccoglie **Guida rapida**, **Mostra QR** e **Ricomincia**. Non occupa una seconda fascia sopra il menù. La guida propone quattro passaggi: ordine, cucina, personalizzazione del locale e invito. Le spunte della presentazione appartengono alla prova corrente.

Ogni browser riceve un cookie casuale HttpOnly e una prova distinta. **Ricomincia** rinnova menù, impostazioni, ordini e carrello; la stessa rotazione avviene dopo 24 ore. Le vecchie scritture vengono rifiutate. Il nome di prova resta associato al browser. Il reset rende inaccessibile il vecchio namespace tramite le API demo, ma **non elimina fisicamente i record archiviati**: una futura politica di conservazione e pulizia va definita prima dell’uso pubblico continuativo.

Dal profilo si può creare un nome di prova oppure aprire **Presenta il servizio / Collabora**. Il nome di prova non è un account reale e non si trasferisce su un altro telefono. Per salvare il profilo collaboratore, una visita o un invito occorre un account con **email verificata**. I dati del collaboratore usano il servizio centrale e non vengono cancellati dal reset della demo.

Il QR generale usa l’origine della pagina corrente, compresi dominio, protocollo e porta. Il QR della sede include soltanto il token pubblico dell’invito; nessun cookie o segreto della sessione. La generazione SVG avviene sul server senza servizio QR esterno. Su localhost il collegamento è correttamente locale: un altro telefono deve aprire un indirizzo pubblico o di rete raggiungibile, come spiegato nel dialogo.

## Visite, mappa e premio

- **Grigio — Da visitare:** scheda di fonte, nessuna visita registrata.
- **Arancione — Segnalato:** presentazione registrata, nessuna adesione verificata.
- **Rosso — Non ha ancora accettato:** si può tornare o far presentare il locale a un’altra persona.
- **Verde — Aderente:** soltanto da attivazione/pagamenti verificati, mai da una dichiarazione del collaboratore.

Il numero di persone conta account distinti con visita dichiarata. Ripetere o aggiornare una visita non aggiunge una persona. La spunta personale indica le sedi già visitate dall’account corrente. La dichiarazione non certifica un sopralluogo: il modulo richiede di confermare di avere parlato con il gestore e limita a dieci nuove sedi al giorno per account. Il pubblico non riceve identità, email o token altrui.

Più persone possono avere un invito per la stessa sede. Il premio segue **l’invito utilizzato dal gestore per avviare l’attivazione**; una riserva condizionale impedisce che un invito successivo cambi il vincitore o che due gestori acquisiscano la stessa sede. Un solo premio per sede, fino a **15 euro**, dopo **una mensilità pagata e verificata più il costo iniziale**. Fatture e periodi sono deduplicati, con revoca dopo rimborso. Le vecchie condizioni già memorizzate negli inviti restano invariate.

Il menù premio va concordato con la piattaforma: non è presentato come un codice automaticamente spendibile in qualunque locale. Restano da completare condizioni commerciali, account dei fornitori, collaudo dei pagamenti reali e gestione materiale del ritiro.

## Copertura della ricerca

La ricerca geografica comprende i **312 comuni** presenti nei confini della città metropolitana, mediante area OpenStreetMap della relazione **44880**. Il risultato aggrega 52 schede della raccolta dei menù, 217 POI OSM e 17 integrazioni web. Unioni per indirizzo e 21 unioni ulteriori revisionate portano a **241 sedi in 54 comuni**, **236 posizioni** e **58 schede con orari**. Sono inclusi Torino, Chieri, Leinì, Settimo Torinese, Venaria Reale, Ciriè e San Maurizio Canavese, oltre agli altri comuni presenti nel selettore.

La raccolta è stata eseguita il **3 dicembre 2026**; il server Overpass consultato dichiarava uno snapshot OSM al **31 maggio 2026, 22:37:44 UTC**. Non è un censimento completo delle attività fisicamente aperte oggi. Le fonti non contengono tutti i locali, venti POI non hanno un nome pubblicato e cinque schede non hanno una posizione affidabile. La pagina espone questi limiti e permette di proporre sedi mancanti. Non vengono creati punti inventati per riempire i comuni senza risultati.

Le coordinate delle fonti geocodificate sono state controllate contro i confini comunali. Sono state corrette la corrispondenza omonima di Horas a Andezeno e quella di Via Torino a Volpiano per Aladdin di Leinì. Le posizioni di strada restano indicative; **Vai** usa l’indirizzo testuale quando non è disponibile un POI o un civico affidabile. Le variazioni 9/13 di Aladdin e gli orari discordanti sono dichiarati nella scheda.

Gli orari vengono mostrati come **Orari indicati dalla fonte**, traducendo i giorni senza inferire Apertura attuale. Le finestre di consegna o ritiro vengono indicate come tali. Quando le fonti divergono, il dato non è trasformato in una promessa di apertura.

## Sorgenti e aggiornamento

File versionati:

- `research/torino-collaborazione-base.json`: raccolta dei menù, coordinate e link di provenienza.
- `research/torino-metropolitana-osm.json`: POI pubblici e metadati dello snapshot, senza dati dei collaboratori.
- `research/torino-metropolitana-integrazioni.json`: pagine pubbliche, indirizzi, note e orari aggiuntivi.
- `research/torino-collaborazione-unioni.json`: coppie accorpate con motivazione; due sedi adiacenti non sono unite per sola prossimità.
- `webapp/scripts/build-collaboration-directory.mjs`: costruzione riproducibile di `webapp/data/collaboration-targets.json`.

Da `webapp`, `node scripts/build-collaboration-directory.mjs` rigenera la directory; `node scripts/build-collaboration-directory.mjs --check` confronta il risultato. Non effettua richieste esterne. Per un aggiornamento delle fonti occorre acquisire un nuovo snapshot, revisionare nomi/indirizzi/unioni e ripetere i controlli geografici. Non è configurato un aggiornamento automatico e gli orari non sono consultati in tempo reale.

Fonti tecniche e geografiche consultate:

- [OpenStreetMap e attribuzione ODbL](https://www.openstreetmap.org/copyright), [relazione della città metropolitana](https://www.openstreetmap.org/relation/44880), [Overpass QL](https://wiki.openstreetmap.org/wiki/Overpass_API/Overpass_QL).
- [Confini comunali derivati dai dati ISTAT](https://github.com/guglielmo/geojson-italy), file `geojson/limits_P_1_municipalities.geojson`.
- [Nominatim: regole d’uso](https://operations.osmfoundation.org/policies/nominatim/), [ricerca](https://nominatim.org/release-docs/latest/api/Search/) e [lookup di oggetti OSM](https://nominatim.org/release-docs/latest/api/Lookup/). Raccolta una tantum, richieste sequenziali distanziate, User-Agent identificativo e risultati memorizzati; nessun servizio generale di geocodifica nel prodotto.
- [Regole delle tile OSM](https://operations.osmfoundation.org/policies/tiles/): attribuzione visibile, nessun download massivo o precaricamento offline.
- [Google Maps URLs](https://developers.google.com/maps/documentation/urls/get-started) e [Apple Unified Map URLs](https://developer.apple.com/documentation/mapkit/unified-map-urls). Nessuna chiave API richiesta per i collegamenti di navigazione.

I link alle fonti commerciali sono conservati nelle singole schede, comprese pagine del locale su Just Eat, Deliveroo e siti propri quando disponibili; le directory secondarie restano riconoscibili come fonti da confermare.

## Verifiche

**Regole e API:** 116 test preesistenti, 17 test pagamenti e 27 test demo/collaborazione superati, per 160 test. I nuovi casi verificano isolamento della prova, rinnovo a 24 ore, token, permessi, riservatezza, visite concorrenti, riapertura dopo mancato assenso, attribuzione concorrente del premio, una mensilità canonica, rimborso, unioni delle fonti e collegamenti Maps. I test delle integrazioni usano trasporto e archivio simulati e non rappresentano un incasso reale.

`npm run test:demo:api`, contro il server locale, supera sei gruppi: due visitatori separati, modifiche isolate, comanda altrui rifiutata, ripristino con nome conservato e secondo visitatore invariato, CSRF/generazione scaduta, assenza di accesso collaboratore tramite identità demo, QR valido e token non valido rifiutato. Nessun dato di locali reali viene modificato da queste prove.

**Interfaccia:** Presenta, Locali e I tuoi inviti verificati a 320/390/768/1440 px, senza overflow orizzontale. Dialoghi guida, QR e ripristino verificati sugli stessi formati. Sul telefono controllati filtri Leinì/Chieri/Torino, ricentramento, selezione del punto, indirizzo, orari K2 Chieri, Vai con entrambi i collegamenti e richiesta di registrazione per salvare una visita. Guida → Cucina e Ricomincia riportano alle viste previste. Nessun errore console nel percorso osservato. Sono prove con viewport emulato, non un collaudo su telefoni fisici né un audit completo di accessibilità.

**Controlli finali:** TypeScript e build Vinext riusciti, directory riproducibile con `--check`, `npm run verifica` e `git diff --check` superati. Scansione di 143 file della build client senza corrispondenze con il segreto server configurato. La build mantiene gli avvisi già presenti per dimensione dei chunk e duplicazione del nome CSS `workspace-access`; non sono errori di compilazione.

Restano da provare email effettivamente ricevuta, accesso su due dispositivi fisici, pubblicazione HTTPS e account reali dei fornitori. Non sono stati creati account business, premi reali o visite fittizie nel registro pubblico.
