# REBITES in Reflaxel e domini dei locali

Intervento del 3 dicembre 2026, decisione D42. Il sito commerciale rimane nel progetto `D:\Softwares\Flexius Industries Website`; il motore ordini rimane in questo repository. Non viene duplicata l’applicazione per cliente.

## Sito commerciale

Il progetto Reflaxel comprende `/rebites` e `/rebites/demo`, oltre alle versioni nelle tre lingue già presenti. L’indirizzo breve non viene forzato sotto `/it`. Header con due liste principali: **Web & Comunicazione** (Idee → realtà, Siti web, Marketing) e **Software** (RE: Showroom, RE: Fabbriche, REBITES). Mouse, clic, tastiera e menu mobile sono gestiti separatamente per evitare chiusure durante lo spostamento tra le liste.

La presentazione combina viola Reflaxel e arancione del prodotto. Comprende otto schermate reali della demo, ottimizzate in WebP, viste esplorabili, funzioni, flusso cliente/cucina, esempio del dominio, prezzi proposti e ingresso al gestionale. Le schermate possono essere ingrandite in un dialogo nativo con dimensione originale, adattamento, apertura del file e chiusura da tastiera. La correzione richiesta dall’utente elimina i ritagli inferiori dei telefoni e dell’esempio del dominio; il testo resta visibile prima dell’animazione di ingresso.

Prezzi e limiti restano quelli concordati: 30 euro/mese più 50 euro sito oppure 50 euro/mese più 100 euro sito; condizioni, inclusioni e IVA da definire. Nessun acquisto dal sito commerciale e nessun conto di pagamento non collaudato è presentato come attivo.

La demo incorporata usa il backend esistente; invito e area collaboratore vengono conservati nei collegamenti. La pagina commerciale richiede solo il nome breve del locale e apre il suo ingresso riservato. Le credenziali non vengono raccolte da Reflaxel.

## Domini e archivio comune

Formato scelto dall’utente: **`nomeazienda.bites.reflaxel.com`**. La radice apre il menù mediante il percorso pubblico esistente; `/gestione` richiede il login del gestore. `tenant-host.ts` ammette un solo sottodominio diretto, valida il nome e rifiuta domini somiglianti o valori riservati. Il dominio è un indizio di instradamento, non una prova di autorizzazione.

Le API confrontano sottodominio e sede richiesta. Un parametro `venue` diverso viene respinto prima di eseguire letture riservate. Le pagine pubbliche e la gestione verificano la stessa corrispondenza; l’accesso proprietario continua a dipendere dall’utente verificato e dal registro dei locali. Il client non sceglie `owner_id`. Menù, impostazioni e ordini utilizzano le tabelle e le regole del backend comune già configurato con Supabase. Non serve una nuova migrazione.

`GET /api/venue` fornisce i collegamenti del menù e della gestione. **Il sito → Link per Google Maps** copia l’URL del menù; in locale e senza dominio configurato resta il percorso `/locale/[slug]` funzionante. Il rinnovo della demo rimane separato dalla produzione.

## Configurazione prima della pubblicazione

Nel build environment di Reflaxel impostare `VITE_REBITES_DEMO_URL` con l’URL HTTPS effettivo del backend, terminante in `/demo`. Non occorrono credenziali del database nel frontend commerciale. La build pubblica senza questa configurazione mostra la demo in preparazione; non manda un visitatore a localhost. Lo sviluppo locale usa il server 5173.

Nel backend configurare, dopo il collegamento dei domini:

```text
REBITES_TENANT_DOMAIN=bites.reflaxel.com
DEMO_PUBLIC_URL=https://reflaxel.com/rebites/demo
PLATFORM_SITE_ORIGIN=https://reflaxel.com/rebites
```

`DEMO_PUBLIC_URL` mantiene QR e link pubblici sulla pagina Reflaxel e conserva il token dell’invito. Senza impostazione viene mantenuta l’origine corrente, come nella demo locale.

DNS, associazione dei domini al backend, certificati HTTPS e URL di ritorno Supabase Auth richiedono la configurazione sul provider effettivo. Il codice non crea né certifica sottodomini da solo. Si può usare un instradamento wildcard se supportato, oppure configurare i singoli domini. Il 3 dicembre 2026 l’utente ha confermato di non avere ancora un indirizzo pubblico del backend. La demo resta disponibile in locale; pubblicazione e verifiche esterne sono registrate in OPS-007.

## Evidenze e limiti

Le modifiche Reflaxel sono state preparate e verificate in un’anteprima separata e applicate al progetto originale con controllo SHA-256 dei file di partenza e copia di sicurezza. Le modifiche preesistenti di Studio e delle altre aree sono conservate, senza includerle in un commit o in una pubblicazione automatica.

Nel motore: sette nuovi test per sottodomini, domini ingannevoli, richiesta di un altro locale, link pubblici e QR dell’invito. Insieme ai 116 precedenti, 17 pagamenti e 27 demo/collaborazione portano il totale a 167. Trasporto e identità dei test di integrazione sono simulati; restano i collaudi esterni già aperti nel backlog.

Nel sito: controlli TypeScript dei nuovi componenti, test degli URL e delle traduzioni, build e metadati statici. Sono stati osservati 28 abbinamenti vista/formato a 320/390/768/1440 px, i dialoghi sugli stessi quattro formati, la navigazione mobile/desktop e le versioni inglese e romena. La demo incorporata è stata osservata a 390 px con contenuto del backend e spazio utile corretto; le prove API locali verificano separatamente il backend. Le azioni nell’iframe non sono dichiarate collaudate dall’automazione, che non è riuscita ad azionare i controlli del documento incorporato.

Il controllo generale delle traduzioni del progetto Reflaxel segnala testi Studio già presenti e non tradotti; i nuovi testi REBITES sono coperti. Nessun collaudo su telefoni fisici, DNS o incassi reali viene dichiarato concluso. Stato finale delle prove registrato nel backlog.

## Rifinitura del movimento (DES-015)

Su richiesta del 3 dicembre la struttura approvata resta invariata. Le schermate ricevono un movimento di profondità vicino a quello di RE: Showroom, lieve sul telefono. Le viste Cliente/Cucina/Gestore ruotano ogni 7 secondi; le quattro funzioni ogni 8, con dissolvenza, piccoli spostamenti e avanzamento visivo sul selettore. Le descrizioni riservano l’altezza massima per evitare salti.

Pausa globale, hover e focus sui contenuti, immagine ingrandita, documento nascosto e visibilità della sezione regolano i cicli. La ripresa funziona anche dal comando ancora a fuoco. La preferenza di movimento ridotto spegne i cicli e le trasformazioni. Non viene modificata la preferenza del sistema durante il collaudo.

Osservati entrambi i cicli, selezione manuale, tastiera, pausa e ripresa, immagine ferma per oltre un intervallo ed Escape con ritorno del focus. Percorse le sette schede a 320/768/1440 px, senza overflow e con altezza costante; a 390 px osservate ripresa e apertura dell’immagine con tocco diretto e tastiera. Nessun errore console nel percorso finale. TypeScript, test REBITES degli URL e build Vite superati. Nessun cambiamento a backend, DNS o prezzi.
