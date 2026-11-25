# Procedura per i locali pilota

Il test serve a verificare se il locale riceve ordini diretti, se il personale riesce a gestirli durante il servizio e se il proprietario sceglie di mantenere il sistema al prezzo proposto. Il traguardo iniziale è presentarlo a 10–15 attività, attivare tre prove e ottenere due prosecuzioni a pagamento; sono obiettivi, non risultati già ottenuti.

## Presentazione della demo

Visitare il locale fuori dall'orario di punta e mostrare un solo ordine completo: personalizzazione, invio, arrivo in cucina, pronto e aggiornamento sul telefono. Tenere distinta la demo dall'apertura di ordini reali.

Testo iniziale utilizzabile a voce: «Ti preparo il sito del tuo locale: i clienti scelgono il kebab dal telefono e ordinano per il ritiro. Tu ricevi tutto su uno schermo, con ingredienti e orario. L'idea è 250 € per il sito e 30 € al mese per il sistema, con una prova di 30 giorni. Ti mostro come arriverebbe un ordine?»

Prima di formulare una proposta definitiva risolvere Q02–Q04 nel registro decisioni. Non promettere incassi, clienti nuovi o risparmi quantificati senza dati del locale.

## Raccolta iniziale

Usare `templates/scheda-locale.md` per menu, listino, opzioni, allergeni, fotografie utilizzabili, orari, capacità e dispositivo. Annotare come arrivano oggi gli ordini e quale passaggio crea più interruzioni. Registrare interesse e prossimo passo in `contatti.md`.

Le schede con dati reali vanno conservate in `operations/locali-reali/`, esclusa dal versionamento. Questa esclusione non sostituisce una procedura di accesso, conservazione e cancellazione da definire per il servizio.

## Attivazione

1. Verificare QA-002 e OPS-003, poi completare menu, contatti e condizioni del singolo locale.
2. Configurare gli accessi del proprietario e del personale; provare la separazione da un altro locale.
3. Eseguire sul dispositivo effettivo un ordine con extra, uno senza ingredienti e uno con pagamento al ritiro. Se sono previsti pagamenti online, collaudare anche esito positivo, fallimento e rimborso nell'ambiente di test.
4. Provare esaurito, pausa, chiusura, fascia piena e riconnessione. Il personale deve riconoscere un mancato aggiornamento e sapere come sospendere gli ordini.
5. Verificare con il referente del locale il flusso fiscale e i materiali informativi necessari. Attivare i pagamenti reali soltanto dopo l'onboarding e il collaudo della configurazione effettiva.
6. Formare lo staff su accettazione, pronto, consegnato, rifiuto e incasso al ritiro. Consegnare una procedura breve per gli imprevisti.
7. Registrare istante di inizio e fine prova, referente e recapito di assistenza. Avviare un primo servizio con un volume controllato e osservato dal locale.

## Controlli durante la prova

Raccogliere feedback dopo il primo servizio, al giorno 7, al giorno 21 e alla fine. Questi controlli sono una procedura proposta; non sono promemoria automatici già programmati.

Misurare ordini ricevuti e ritirati, problemi, tempi tra ricezione e pronto, utilizzo da parte dello staff, tempo dedicato all'assistenza e disponibilità a pagare. Tenere separati ordini di test e ordini reali. Il numero di ordini da solo non dimostra redditività: confrontarlo con costo e tempo del servizio.

## Fine prova

Chiedere una scelta esplicita sulla prosecuzione e registrarla. Se il locale prosegue, applicare le condizioni economiche concordate e comunicare la data di decorrenza. Se non prosegue, chiudere i nuovi ordini senza perdere quelli già accettati e seguire la procedura concordata per dati, dominio ed esportazione. Documentare il motivo, così il prodotto migliora sulla base del test.
