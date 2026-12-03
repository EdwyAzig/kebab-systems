# Preparazione della piattaforma e interfaccia mobile

Aggiornamento del 2 dicembre 2026. Il proprietario del progetto non dispone ancora di account business per i pagamenti. La configurazione per ogni nuovo locale passa dall’interfaccia; account, infrastruttura e collaudo esterno sono prerequisiti della singola piattaforma. Nessun incasso reale è stato eseguito o certificato.

## Spazi distinti

- `/`: scelta tra gestione, demo e presentazione commerciale.
- `/demo`: cliente, cucina e gestione dimostrativi, con archivio D1/Blobs separato dai locali reali. I collegamenti dei conti sono disabilitati.
- `/accedi` e `/gestione`: email verificata Supabase, sessione opaca HttpOnly, locale associato sul server. L’intestazione Sites non concede accesso ai locali reali.
- `/locale/[slug]`: menù del locale pubblicato; anteprima privata per il proprietario. Un cliente non può cambiare menù o leggere gli ordini di altri clienti. Si può ordinare come ospite con identità privata nel cookie.
- `/piattaforma`: configurazione riservata all’UUID amministratore impostato nell’hosting.
- `platform-site`: presentazione autonoma, anteprima locale su 5175. Il modulo locale usa esclusivamente l’archivio demo; “Configura il tuo locale” apre la gestione reale. Il token dell’invito attraversa accesso e attivazione.

Il motore dell’applicazione è unico. Il nuovo locale parte con menù vuoto, ordini in pausa e sito nascosto. Nome, logo, orari, contenuti e tema si modificano dalla gestione. Pubblicazione, copia del link e uscita sono raccolti in “Il sito”. Non sono stati aggiunti account o dati di aziende reali.

## Collegamenti di pagamento implementati

Stripe: Accounts v2 con dashboard completa, onboarding ospitato e Checkout con addebito diretto al conto collegato. L’SDK usa la propria versione API supportata; non viene imposta una versione futura tramite cast. Le richieste usano idempotenza e importi server in centesimi.

Mollie: applicazione Connect OAuth, stato monouso vincolato a gestore e locale, token cifrati e rinnovo, verifica onboarding/profilo e checkout ospitato. Il webhook recupera lo stato canonico dall’API, controllando conto, profilo, modalità, ordine, valuta e importo.

PayPal: onboarding Multiparty mediante partner referral, consenso esplicito, verifica del conto del venditore e Orders API con beneficiario. L’acquisizione segue lo stato APPROVED verificato sul server; il webhook viene verificato tramite l’API PayPal. Richiede l’abilitazione partner della piattaforma. Il possesso di una normale applicazione PayPal non viene presentato come sufficiente.

Il gestore vede tre schede con “Collega”, “Completa”, “Verifica” o “Apri”. Il checkout propone soltanto i servizi collegati e scelti dal locale. Carte e wallet sono presentati dal checkout del fornitore in base alla sua disponibilità. Il confronto degli altri servizi rimane consultabile, senza attribuire loro un collegamento operativo: Satispay diretto e gli altri adattatori non sono implementati.

Il ritorno del browser non imposta lo stato pagato. La riconciliazione legge il fornitore; Stripe verifica firma e conto dell’evento, Mollie anche il riferimento privato della notifica, PayPal la firma tramite il servizio del fornitore. Eventi ripetuti non duplicano l’ordine o il premio. L’ordine online non pagato non può avanzare in preparazione; il pagamento online non può essere forzato dal comando “Segna pagato”. Prova del fornitore, demo e produzione hanno etichette diverse.

## Inviti e vendita del servizio

I piani conservano i prezzi richiesti: 30 €/mese + 50 € sito oppure 50 €/mese + 100 € sito, memorizzati in centesimi. L’amministratore predispone i prezzi su Stripe dall’interfaccia. Prima del checkout sono richiesti condizioni pubblicate, scelta del trattamento IVA, Stripe Tax configurato e webhook abbonamenti. Non sono state inventate inclusioni dei piani o condizioni commerciali. Il portale abbonamenti va abilitato sull’account Stripe prima dell’utilizzo.

La sessione di abbonamento è associata al locale autorizzato. L’invito deve corrispondere alla sede e non può essere attribuito al proprio account o al locale di origine. Una riserva impedisce di attribuire lo stesso invito a più attivazioni. Il costo iniziale è nel primo checkout; nessun periodo di prova gratuito è attivato automaticamente.

Il premio automatico usa fatture recuperate dall’API Stripe: abbonamento e cliente corrispondenti, prezzo mensile previsto, importo effettivamente acquisito, costo iniziale pagato, periodi mensili distinti di almeno 27 giorni. Test, prorata, importi zero, pagamenti manuali esterni e addebiti rimborsati o contestati non qualificano. Il buono massimo è 15 €, una sola emissione con identificatore deterministico, spendibile nel locale di origine. Le revisioni impediscono che un aggiornamento precedente sovrascriva l’esito di uno successivo. Un rimborso può revocare il buono; un buono già speso richiede riconciliazione operativa della piattaforma.

La verifica manuale del premio rimane disponibile esclusivamente nella demo. In produzione non è un sostituto della fatturazione verificata.

## Installazione iniziale, una sola volta

1. Nell’hosting configurare URL Supabase, chiave anon per Auth e service role solo server; configurare email di conferma, URL del sito e reindirizzamenti di Supabase Auth.
2. Applicare `webapp/drizzle/supabase_0001_init.sql` e `supabase_0002_atomic_orders.sql`. In alternativa, con `DATABASE_URL` nell’ambiente del terminale: `npm run platform:db:install` da `webapp`. Le tabelle hanno RLS; la funzione di conferma è riservata alla service role.
3. Configurare una chiave casuale di 32 byte in Base64 come `PLATFORM_VAULT_KEY`, conservarla nel backup e impostare `PLATFORM_ADMIN_USER_ID` all’UUID dell’amministratore verificato. Il primo iscritto non diventa amministratore automaticamente.
4. Entrare in `/piattaforma` e compilare i fornitori scelti. Le credenziali sono cifrate con AES-GCM; nessuna chiave viene restituita dalle API di configurazione. Il singolo locale non modifica variabili o file.
5. Registrare callback e webhook indicati nell’interfaccia. Collaudare prima i sandbox, poi abilitare la produzione con i fornitori. Il cambio di ambiente non riutilizza conti o tentativi dell’altro ambiente.
6. Per ogni locale: accesso, nome e indirizzo del sito, contatti, menù, orari, collegamento del conto e pubblicazione dall’interfaccia.

La funzione Postgres serializza le conferme per locale, confronta il catalogo letto dal server, verifica capacità e idempotenza e assegna il numero giornaliero. Se la migrazione manca, gli ordini reali falliscono esplicitamente; non si ripiega su un archivio locale.

## Verifiche e limiti effettivi

La suite precedente conserva 116 test superati. `npm run test:payments` aggiunge 16 prove con trasporto HTTP e archivio simulati: cifratura/alterazione, isolamento dei conti, importi server, idempotenza, firme errate, conto errato, pagamento in attesa, riconciliazione, rimborso, Mollie, acquisizione PayPal, servizio non implementato, fatture mensili, singolo premio e revoca, permessi cliente e riservatezza degli ordini. La prova della firma usa la libreria Stripe e una chiave sintetica. Nessuna chiamata esce verso un fornitore durante questi test.

Controlli browser con dati QA separati: 36 combinazioni del profilo a 320/360/390/440/768/1440 px, 20 delle impostazioni e 16 di Clienti a 320/390/768/1440 px, sei del checkout e quattro della presentazione. Nessun overflow orizzontale rilevato. Verificati visivamente icone del profilo, schede dei tre fornitori disabilitate nella demo, quindici comande a 320 px e accesso riservato della gestione. Queste prove non equivalgono a un audit completo di accessibilità o a un collaudo dei fornitori.

Controlli finali: TypeScript superato, build Vinext completa riuscita dopo gli ultimi ritocchi, 16 nuove prove superate (132 con le 116 precedenti). Scansione di 153 file testuali della build: nessun valore delle chiavi server presente. Verifica HTTP locale: ingresso/demo/Auth 200; configurazione piattaforma 403 senza amministratore, creazione locale 401 senza sessione, pagamento demo 409 e vecchio endpoint Stripe 403, anche con intestazione utente contraffatta. Verifica piano: 46 attività e 52 collegamenti coerenti. La coda QA è stata arrestata; anteprima principale e commerciale rimangono accese. La scansione Tailwind è limitata ad app e componenti, evitando i vecchi archivi/dipendenze del workspace. Credenziali e variabili di sviluppo non vengono inserite nelle variabili della build.

Mancano ancora il collaudo provider con account business, prove reali di due locali/dispositivi, accessi cucina distinti, recupero password, scadenza/rilascio delle prenotazioni online abbandonate e riconciliazione degli ordini pagati dopo il rifiuto. Rimangono requisiti del pilota; PAY-001, DEV-008, CRM-002 e MKT-002 non vengono segnati conclusi.

## Installazione Supabase verificata — 3 dicembre 2026

Applicati entrambi gli script SQL al progetto Kebab-Systems configurato dal server, con commit in un'unica transazione e notifica di aggiornamento dello schema PostgREST. Tabelle e indici della prima migrazione erano già presenti; la seconda ha aggiunto `commit_restaurant_order` e i permessi necessari al server. Il progetto diverso visibile nel connettore non è stato modificato. La connessione diretta IPv6 non è raggiungibile da questo ambiente: usato il pooler di sessione IPv4 mostrato dal pannello del progetto, con CA ufficiale Supabase, verifica del certificato e del nome host. Nessuna credenziale è stata aggiunta al repository.

Verificati RLS sulle tre tabelle, SELECT/INSERT/UPDATE/DELETE della service role e assenza di tali permessi per anon e authenticated. La funzione ha `security invoker`, `search_path` vuoto ed EXECUTE solo per la service role fra i ruoli applicativi. Le tre letture REST senza righe restituiscono 200; la RPC con locale inesistente restituisce l'errore previsto `P0001`, mentre la stessa chiamata anonima è rifiutata con 401 e `42501`.

Dieci verifiche eseguite su Postgres assumendo il ruolo server: primo ordine e numero giornaliero; ripetizione senza duplicati; ripetizione con stato/versione correnti; chiave riutilizzata con contenuto diverso; fascia piena; capacità e numerazione isolate per locale; catalogo modificato; fascia successiva e numero progressivo; ordini in pausa; locale non configurato. Tutti i dati sintetici erano dentro una transazione annullata: controllo finale con zero impostazioni e ordini residui. Queste prove verificano la funzione e non sostituiscono il collaudo degli accessi applicativi su due locali e dispositivi reali o delle conferme simultanee.

## Fonti tecniche

- [Stripe Accounts v2](https://docs.stripe.com/connect/accounts-v2/account-creation) e [addebiti diretti](https://docs.stripe.com/connect/direct-charges?platform=web&ui=stripe-hosted).
- [Webhook Stripe](https://docs.stripe.com/webhooks), [pagamenti delle fatture](https://docs.stripe.com/api/invoice-payment/list) e [Stripe Tax con Checkout](https://docs.stripe.com/tax/checkout).
- [Mollie Connect](https://docs.mollie.com/docs/connect-getting-started), [OAuth](https://docs.mollie.com/docs/authentication-via-oauth) e [attivazione](https://docs.mollie.com/docs/connect-go-live).
- [PayPal onboarding](https://developer.paypal.com/docs/multiparty/seller-onboarding/before-payment/), [Orders capture](https://developer.paypal.com/docs/api/orders/v2/#orders_capture) e [webhook](https://developer.paypal.com/api/rest/webhooks/rest/).
- [Supabase: protezione API](https://supabase.com/docs/guides/api/securing-your-api) e [ruoli Postgres](https://supabase.com/docs/guides/database/postgres/roles).
- [Connessioni Supabase](https://supabase.com/docs/guides/database/connecting-to-postgres) e [verifica TLS](https://supabase.com/docs/guides/platform/ssl-enforcement).
- [Tailwind: sorgenti esplicite](https://tailwindcss.com/docs/detecting-classes-in-source-files).
