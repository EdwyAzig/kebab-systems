# Verifica di profilo, inviti e presentazione commerciale

2 dicembre 2026. Solo dati sintetici e contatti `example.invalid`. La demo principale non riceve ordini, profili o segnalazioni di collaudo.

## Verifica funzionale

Suite del prodotto: **112 test superati**, inclusi sei casi per normalizzazione delle sedi, controllo dei duplicati, rinomina della stessa sede, periodo di attesa, limite delle richieste aperte, proiezione pubblica senza dati del referente, validazione commerciale e importi in centesimi. Restano coperti prezzi server, ricette indipendenti, disponibilità bevande, ordine/pagamento separati e cucina.

`webapp/scripts/test-referral-api.mjs`, eseguito solo contro `127.0.0.1:5174` dopo controllo dell’identità `local-business-qa-2026-12-01`: sei gruppi di controlli superati.

- Due segnalazioni contemporanee producono una sola attribuzione. Rinominare la stessa sede non aggira il controllo. Identità cliente derivata dal server.
- Link opaco con sole informazioni della sede. Richiesta del gestore idempotente anche in concorrenza. Indirizzo diverso dall’invito, email invalida e origine esterna rifiutati.
- Interesse del gestore senza premio. Il registro non contiene referente, contatti, evidenze o numero delle mensilità pagate.
- Condizioni fotografate alla segnalazione: modificarle dopo non cambia soglia e valore previsti. Due verifiche simultanee emettono un solo buono. Un’evidenza non può premiare due sedi.
- Esito negativo motivato, attesa di 90 giorni e blocco della qualificazione di un invito rifiutato.
- Interesse commerciale diretto visibile nel registro, attribuzione retroattiva a un nuovo referente bloccata anche cambiando nome.

Le vecchie segnalazioni senza sede restano nel profilo e nella gestione; un nome già presente con esito non negativo impedisce un nuovo invito finché la piattaforma non verifica la sede.

## Verifica dell’interfaccia

Browser locale, **360, 390, 768 e 1440 px**:

- Sei sezioni del profilo: 24 combinazioni, pagina senza scorrimento orizzontale. La navigazione può scorrere senza allargare la pagina.
- Quattro passaggi del menù: 16 combinazioni. Dialogo dentro la larghezza disponibile, prezzo e azioni raggiungibili, bozza conservata attraversando i passaggi.
- Presentazione commerciale: quattro larghezze, moduli e pulsanti entro la pagina. La scelta del piano aggiorna la selezione del modulo.
- Da telefono: invito creato tramite modulo e link copiato; presentazione con sede precompilata non modificabile; proposta Plus e contatti sintetici inviati. Nel profilo appare **Gestore interessato** dopo l’aggiornamento; nessun premio per la sola richiesta.
- Popup sul menù dopo 12 secondi alle condizioni previste. Apre gli Inviti e non ricompare nel successivo intervallo di osservazione dopo la chiusura. Local storage usato solo per la preferenza di visualizzazione.
- Menù con sola bevanda creato dalla UI, nome/prezzo personalizzati, anteprima, aggiunta alla bozza e Salva tutto. Una successiva lettura API ritrova il prodotto e il preventivo server restituisce **890 centesimi** con le vere preselezioni del configuratore.
- Gestione inviti: richiesta del sito commerciale visibile, esiti di prova disponibili, emissione disabilitata senza riferimento della verifica. Nessun errore della console osservato durante i percorsi.

Archivio, cache e identità del collaudo sono separati. In QA il mock di accesso del browser è disattivato: un cookie della demo principale non cambia il proprietario dello spazio di prova.

## Controlli tecnici

TypeScript senza emissione, build Vinext con le nuove API, lint mirato dei componenti e servizi, verifica del piano e controllo degli spazi nel diff. Il lint conserva l’avviso sulle immagini HTML usate nell’editor, senza errori bloccanti. Gli avvisi della build sui tempi dei plugin non sono errori.

Avvio della presentazione: `npm run commerciale` dalla radice con Node nel PATH, oppure il comando portabile in [platform-site/README.md](../platform-site/README.md). Gestionale su 5173 e presentazione su 5175 sono processi distinti.

## Limiti

Nessun incasso, messaggio, contratto o nuovo account reale. La richiesta commerciale è un interesse persistito nella demo. La verifica manuale del premio è rifiutata in produzione; non sostituisce un webhook autenticato. Per il programma reale restano CRM-002, PAY-001 e MKT-002: accesso centrale, qualificazione dell’abbonamento, verifica fiscale della sede, contestazioni/revoche e accordi di rimborso dei pasti.

Il controllo della sede è testuale: non certifica l’esistenza dell’attività o la distinzione del titolare. I dati devono essere verificati prima del premio reale. Il registro non è un censimento geografico; nessuno stato inventato viene assegnato ai locali della precedente ricerca di Torino.

Nessuna pubblicazione o attivazione di pagamenti reali. Collaudo nel browser, non su telefoni fisici o durante un turno di servizio.
