# Architettura del sistema

D44 aggiunge la regola comune `order-transition`: incasso/ritiro o override motivato nel medesimo aggiornamento con controllo versione in SQL, Supabase e Blobs; presa visione del programmato separata dalla preparazione. Blobs usa ETag e consistenza strong per le comande. Disponibilità giornaliera nei ProductOverride, applicata da catalogo e preventivo; pubblicazione reale controllata sul server. La bozza UI vive nel dispositivo, non nel menù pubblico. [Dettagli e limiti](35-verifica-pre-pilota-mobile.md).


## Evoluzione D42 — presentazione e sottodomini

Reflaxel ospita il frontend commerciale; il backend REBITES rimane comune. I sottodomini diretti di `bites.reflaxel.com` risolvono una sede esistente e aggiungono un vincolo alle normali verifiche di accesso delle API. Il parametro del locale non può cambiare sede sul dominio di un altro locale. Il collegamento pubblico viene generato da `/api/venue`, senza affidare la scelta del proprietario al client. Demo incorporata e QR possono usare un indirizzo pubblico configurato, senza duplicare ordini o dati nel frontend commerciale. [Configurazione e limiti](32-integrazione-reflaxel.md).

## Evoluzione D40–D41 — demo e collaboratori

Le descrizioni storiche D29/D31 della demo condivisa sono superate: `/api/demo` e le API legacy entrano in `withDemo`, che verifica un cookie casuale HttpOnly, ne usa l’hash come identità privata del browser e risolve una generazione valida per 24 ore. Ordini, impostazioni e programmi dimostrativi appartengono al namespace di quella generazione in D1/Blobs. Le scritture provenienti da una generazione precedente sono rifiutate; il reset rinnova il namespace, non elimina fisicamente l’archivio. Gli identificativi degli ordini seed sono distinti per spazio. Nessuna autorità di sessione viene restituita nel JSON.

`/api/collaboration` usa invece Supabase Auth con email verificata e il contesto reale `collaborator:<userId>`. Profilo e programma sono record del servizio centrale, separati dal namespace demo e conservati dopo il reset. La lettura anonima proietta soltanto sedi, stato e conteggio; le scritture richiedono identità server e controllo Origin. Visite e inviti per la stessa sede usano scritture condizionali nello stesso registro piattaforma: un profilo conta una sola volta e l’attivazione riserva atomicamente l’attribuzione al token usato dal gestore. La qualifica del premio legge le fatture canoniche secondo D38/D40. Nessuna nuova tabella o migrazione è necessaria.

La directory pubblica è costruita da sorgenti versionate con unioni revisionate; coordinate e orari sono dati di fonte, non attestazioni attuali. Leaflet è caricato sul client, raggruppa i punti e apre schede con URL Google/Apple Maps. I QR sono SVG generati sul server con origine corrente e solo l’eventuale token pubblico di invito; non trasmettono cookie a servizi QR esterni. Regole, fonti e collaudo in [docs/31](31-demo-collaboratori-mappa.md).

L’estensione D34 aggiunge `platform-site`, frontend commerciale autonomo, e `/api/platform` per presentazione dell’invito e richiesta di interesse. L’anteprima ha un proxy solo locale: non duplica il motore dei ristoranti. `referral-program` usa scritture condizionali nello stesso archivio generico, con contesto piattaforma configurato sul server; demo e QA hanno contesti diversi. Il cliente riceve proiezioni senza contatti o evidenze di pagamento. Le condizioni sono fotografate alla segnalazione. La qualifica dimostrativa può riprendere da un’interruzione senza duplicare il buono, identificato dalla segnalazione. In produzione la verifica manuale è bloccata: identità centrale ed eventi verificati dell’abbonamento restano da integrare. Dettagli in [ricerca e perimetro D34](27-ricerca-profilo-inviti-offerta.md).

Una sola applicazione serve più locali. La configurazione del ristorante determina marchio, catalogo, orari e ritiro. Le tre viste usano lo stesso servizio ordini e gli stessi identificatori, così un aggiornamento della cucina diventa visibile al cliente.

## Scelta di partenza

La demo in `webapp/` usa React 19 e TypeScript. Lo sviluppo locale passa da Vinext/Vite e Cloudflare Workers. D1/R2 servono la demo, separata da Supabase anche quando configurato. I percorsi reali usano un unico Postgres Supabase isolato per locale (D37). La demo Netlify usa `next build` e Blobs, con spazi personali secondo D40. Il selettore Cliente/Cucina/Gestione simula i ruoli della sola prova.

Ogni richiesta della demo controlla l'identità sul server. I dati appartengono all'utente autenticato e le foto caricate sono lette attraverso un'API che verifica il proprietario. L'archivio D1 dell'anteprima locale resta sul PC ed è separato dall'ambiente ospitato. I tre ruoli non sono ancora account staff distinti: il selettore delle viste serve a provare il flusso nello stesso spazio privato. L'isolamento per locale e ruolo previsto sotto resta un requisito del servizio pubblico. Nessuna chiave privata o autorità sul prezzo risiede nel client.

Il server ricalcola prezzi in centesimi, verifica opzioni e disponibilità, deduplica le conferme per chiave e controlla la versione prima di cambiare stato. Il client interroga il server ogni sette secondi. Non si tratta di un collegamento realtime push; non è ancora stato collaudato su due dispositivi fisici. Ordine e pagamento sono campi separati: il pagamento al ritiro resta non incassato nella demo.

Il catalogo versione 5 parte dal menu di una kebabberia classica. Il catalogo versione 2 conserva gruppi e opzioni per prodotto, anche per prodotti creati dal gestore. I modelli sono un punto di partenza, non un elenco vincolante. Il server accetta fino a 12 gruppi e 40 opzioni per gruppo, controlla identificatori unici, nomi, icone ammesse, allergeni, disponibilità, limiti e preselezioni. I gruppi spenti non entrano nel configuratore o nel preventivo. I supplementi sono interi in centesimi; solo i formati ammettono differenze negative e nessuna combinazione valida può portare il prodotto sotto 50 centesimi. Le opzioni obbligatorie uniche sono preselezionate e incluse nel dettaglio ordine senza creare un passaggio di scelta. Il caricamento non ripristina gruppi rimossi dai cataloghi versione 2.

## Moduli

L'estensione D31 conserva la configurazione aziendale in `Settings.business`: identità, calendario, preferenze di pagamento, promozioni e programmi facoltativi. Le impostazioni salvate sono validate sul server e le preferenze non attivano fornitori esterni. `service-calendar` applica turni ed eccezioni ai ritiri; `order-benefits` ricalcola sconti e premi prima della creazione dell'ordine.

Profili, preferiti, premi, segnalazioni e prenotazioni d'uso dei codici usano `platform_records` in D1 o il bucket logico Blobs `platform-records`. Le scritture controllano la versione, con confronto della versione in SQL ed ETag nelle scritture Blobs. Ogni lettura o scrittura verifica il contesto autorizzato; il customerId degli ordini deriva dall'identità server, non dal payload del browser. I punti fotografati nell'ordine sono spendibili solo dopo pagamento e ritiro; i riscatti riferiscono gli ordini da cui consumano i punti.

Il profilo cliente della demo resta dimostrativo e personale al browser secondo D40; il collaboratore usa invece il login reale centrale. Questo non rende transazionale il vecchio archivio ordini Blobs e non sostituisce il collaudo esterno del pilota in CRM-002/MKT-002. Il profilo di collaudo `KEBAB_BUSINESS_QA=1` usa un database, una cache e un’identità demo dedicati; non viene abilitato nei normali avvii o nelle build.

`meal-builder.ts` ricava gli abbinamenti venduti dal catalogo del locale e prepara una nuova scheda personalizzata in Menù. Copia la ricetta di partenza e converte i prezzi degli abbinamenti in supplementi rispetto alla scelta meno cara. La persistenza usa il consueto salvataggio autenticato delle impostazioni. `menuPhoto` conserva gli identificatori di contorno e bevanda da mostrare sulla scheda (oppure null), validati sul server contro le opzioni del prodotto. `menuPhotoSelections` si usa solo nella presentazione del catalogo e non cambia preselezioni o prezzi. Le opzioni possono conservare un `photoId` validato per mantenere la fotografia della bevanda del locale. `restaurantDrinkAvailable` è condiviso dal risolutore cliente/server e dall'editor: nasconde i prodotti non venduti senza riscrivere le scelte memorizzate o impedirne la riattivazione nella scheda bevanda.

`resolveDrinkAvailability` collega gli identificatori delle opzioni bevanda alla relativa scheda del catalogo e ai suoi formati. `configuredProduct` combina disponibilità della bevanda e della scelta specifica prima di costruire configuratore, anteprime e preventivo. La risoluzione non modifica i dati memorizzati. I gruppi obbligatori privi di scelte rendono il prodotto non ordinabile; i gruppi facoltativi vuoti vengono omessi. `priceLine` usa la stessa risoluzione sul server e respinge selezioni non più disponibili.

La possibilità di aggiungere un menù al prodotto singolo usa i gruppi `side` e `drink` del prodotto, con minimo zero, massimo uno e preselezioni vuote. Disabilitare l'offerta spegne i gruppi conservando scelte e prezzi. Nessun nuovo prodotto o collegamento duplicato: `configuredProduct` filtra i gruppi spenti e `priceLine` respinge selezioni estranee o disabilitate sul server. Il gestore configura la stessa bozza e salva tramite le API autenticate esistenti. Il catalogo 14 integra verdure e salse solo dove la ricetta precedente corrisponde ancora al modello, senza sovrascrivere gruppi personalizzati.

| Modulo | Responsabilità |
| --- | --- |
| Identità del locale | Nome, logo, tema, contatti e dominio |
| Catalogo | Categorie, prodotti, opzioni, prezzi e allergeni dichiarati |
| Disponibilità | Orari, chiusure, esauriti, pausa, tempi e capacità per fascia |
| Ordini | Calcolo totale, ritiro, transizioni e storico eventi |
| Pagamenti | Tentativi, esiti verificati, rimborsi e riconciliazione |
| Accessi | Proprietario, cucina e accesso privato del cliente all'ordine |
| Aggiornamenti | Eventi alle viste e recupero dello stato dopo riconnessione |

## Entità e regole dei dati

Ogni prodotto, ordine e configurazione operativa appartiene a un `restaurantId`. Un utente staff ha un ruolo per locale; essere autorizzato nel locale A non permette di leggere o modificare il locale B. Il servizio ricava il locale anche dalla sessione e verifica la corrispondenza, senza fidarsi del solo parametro della richiesta.

L'ordine contiene un identificatore interno non prevedibile, un codice breve per il banco, le righe con una copia di nomi, opzioni e prezzi al momento dell'acquisto, il ritiro, lo stato di preparazione e quello di pagamento. Le modifiche successive del menu non riscrivono la cronologia. Le autorizzazioni e gli eventi di cambio stato restano associati al locale.

Gli importi sono interi in centesimi e la valuta iniziale è EUR. Il server verifica prodotto attivo, opzioni appartenenti al prodotto, limiti di selezione, quantità consentite, prezzi correnti e orari. Il totale ricevuto dal browser è solo un'indicazione da confrontare con quello calcolato.

## Stati indipendenti

```text
Ordine:   received → preparing → ready → collected
                 ↘ rejected
Pagamento al ritiro: unpaid → paid
Pagamento online:   pending → paid → refund_pending → refunded
                    pending → failed
```

Un pagamento già confermato non può diventare fallito. Rappresentare eventuali contestazioni con eventi dedicati. Nel pilota il rifiuto dell'ordine è consentito prima della preparazione. Altri casi di annullamento richiedono un flusso dedicato, fuori dalla prima demo.

Un carrello e una sessione di checkout online in attesa non sono ancora un ordine da preparare. La conferma verificata genera `received`; il pagamento al ritiro genera `received` con `unpaid`. Un rifiuto di un ordine pagato apre `refund_pending`; `refunded` arriva solo dopo conferma del fornitore. Il contratto di integrazione dovrà chiarire questi eventi prima del pilota.

## Operazioni del servizio

| Operazione prevista | Controllo principale |
| --- | --- |
| Leggere il catalogo pubblico | Restituire solo dati pubblici del locale |
| Ottenere un preventivo | Ricalcolare prezzi e validare le opzioni |
| Confermare ordine o checkout | Rivalidare prezzo, esauriti e fascia in un'operazione coerente |
| Ripetere una conferma | Stessa chiave e contenuto restituiscono lo stesso risultato; contenuto diverso viene respinto |
| Leggere stato cliente | Token privato limitato al singolo ordine, senza elenchi o dati staff |
| Elencare ordini cucina | Sessione staff e locale autorizzato |
| Cambiare stato | Ruolo, transizione valida e controllo della versione dell'ordine |
| Aggiornare menu e orari | Ruolo proprietario e locale autorizzato |
| Ricevere evento di pagamento | Firma verificata, evento deduplicato e corrispondenza di importo, valuta e account |

Una modifica simultanea da due tablet non deve saltare uno stato o consegnare due volte. Una risposta persa durante il checkout deve poter essere recuperata senza generare un secondo ordine.

## Fasce di ritiro

Proposta da provare con i locali: fasce da 10 minuti, capacità configurabile per locale e tempo minimo di preparazione. La capacità iniziale conta ordini; se non rappresenta il carico reale, valutare unità di preparazione per prodotto dopo il test.

Il server prenota la capacità in modo atomico. Per il checkout online la prenotazione ha una scadenza; un pagamento arrivato dopo la scadenza deve essere riconciliato con una procedura esplicita, senza perdere l'ordine né promettere una fascia già piena. Non inviare un ordine pagato in cucina senza verificare la sua assegnazione.

Salvare gli istanti in UTC e presentare orari nel fuso del locale, inizialmente Europe/Rome. Gestire la chiusura notturna e il giorno di ritiro, senza affidarsi all'orologio del dispositivo cliente.

## Pagamenti e aggiornamenti

Stripe Connect (Accounts v2, addebiti diretti, dashboard full) è il primo gateway piattaforma (D36 / PAY-001). Onboarding e PaymentIntent sul server; conferma solo da webhook firmato. Riferimento: [direct charges](https://docs.stripe.com/connect/direct-charges). Il canone SaaS è distinto dagli acquisti di cibo. Senza `STRIPE_SECRET_KEY` di test il collegamento resta disattivato; nessun account live è stato creato.

La conferma di pagamento arriva da eventi verificati sul server, non dal ritorno del browser alla pagina di successo. Deduplicare gli eventi e gestire consegne ripetute o fuori ordine, seguendo [webhook Stripe](https://docs.stripe.com/webhooks) e [richieste idempotenti](https://docs.stripe.com/api/idempotent_requests). Costi e disponibilità dei wallet vanno controllati sull'account e sulla configurazione effettivi.

Per lo stato ordini usare un canale aggiornabile dal server e una rilettura completa alla riconnessione. Se il canale non è disponibile, prevedere interrogazioni periodiche. Mostrare ultimo aggiornamento e connessione interrotta. Il suono non deve essere l'unico modo per notare un nuovo ordine.

## Requisiti prima del pilota

Accessi e isolamento verificati con due locali, backup con ripristino provato, gestione dei pagamenti falliti e duplicati, controllo degli esauriti al checkout e procedura per perdita di rete. Completare inoltre la raccolta di allergeni, privacy, termini del servizio e verifica del flusso fiscale con il referente competente. L'ordine digitale non va presentato come documento fiscale.

## Preparazione per quantità e richiami (D33)

La preferenza business.kitchen.batchPreparationEnabled è booleana e disattiva in assenza di dati precedenti. Il riepilogo è derivato dalle righe ancora da preparare di comande accettate; la chiave comprende snapshot della ricetta, selezioni, esclusioni e allergeni. Le note libere isolano la riga per comanda. Gli aggiornamenti usano gli endpoint prep esistenti con autorizzazione del locale e controllo versione; operazioni su più comande possono riuscire parzialmente e richiedono rilettura. Nessuna promozione automatica a pronto, nessuna modifica allo stato pagamento. I richiami sono derivati da createdAt, statusAt e pickup e richiedono la vista aperta.


## Evoluzione D38 — configurazione della piattaforma

I percorsi reali risolvono sessione e locale sul server; le API legacy e /api/demo usano esclusivamente lo spazio dimostrativo. Configurazioni dei fornitori e token OAuth sono cifrati; la configurazione iniziale è riservata in /piattaforma. Stripe usa Checkout ospitato con addebiti diretti; sono predisposti anche Mollie OAuth e PayPal Multiparty. Conferma canonica, controllo conto/importo/valuta e registri condizionali governano ordini e premi. Il checkout del canone è separato dagli acquisti di cibo. I dettagli, l’installazione unica, le verifiche e i casi ancora da collaudare sono in [docs/30](30-piattaforma-pagamenti-accessi.md). Le due migrazioni Supabase, compresa quella atomica, sono state applicate e verificate in D39.
