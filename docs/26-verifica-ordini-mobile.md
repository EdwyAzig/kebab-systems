# Collaudo degli ordini da telefono
Data: 2 dicembre 2026. DES-010. Riferimenti e decisioni in [ricerca ordini mobile](25-ricerca-ordini-mobile.md).

## Ambiente e dati
Sistema principale avviato su 127.0.0.1:5173, conservando nome, configurazione e sei ordini storici esistenti. Nessuna comanda di collaudo aggiunta a quel locale. L’avvio tramite Vite diretto è risultato operativo dopo l’ottimizzazione iniziale delle dipendenze; server principale lasciato acceso su richiesta.

Il collaudo persistente usa localhost:5174, KEBAB_BUSINESS_QA=1, cache e database separati, proprietario sintetico local-business-qa-2026-12-01. Lo script scripts/test-kitchen-api.mjs verifica l’identità prima di scrivere. Sono state predisposte quindici comande: sei nuove, sei in preparazione e tre pronte. Solo nel database QA lo script retrodata alcuni timestamp per riprodurre attese, ritardi e attesa del ritiro.

## Regole e API
106 test superati: i 98 precedenti più otto nuovi casi. I nuovi casi verificano somma di tre ricette identiche con destinazioni distinte, separazione di salse/esclusioni/allergeni/ricette, isolamento delle note libere, normalizzazione delle selezioni, esclusione delle righe finite e delle comande non accettate, precedenza del ritiro vicino e soglie dei richiami. Verificata anche la preferenza disattiva per configurazioni precedenti e la validazione del tipo booleano.

Cinque controlli API superati: preferenza aggregata persistente; creazione di quindici ordini; progresso righe persistente; versione obsoleta respinta con 409; impossibilità di segnare pronto senza confezionamento completato. Lo script usa gli stessi endpoint dell’interfaccia. Non modifica prezzi o importi dal browser.

## Interfaccia e formati
Sedici combinazioni controllate a 360, 390, 768 e 1440 px: coda completa, filtro nuovi, vista per quantità e dettaglio. Nessun overflow orizzontale della pagina. Su telefono quindici schede nella coda e sei nel filtro Nuovi; su tablet/computer board a stati. Ispezione visiva delle quattro larghezze e dei dialoghi.

Verificate ricerca per nome (un risultato), cancellazione della ricerca e richiamo Da controllare. Da fondo coda il filtro porta al primo risultato visibile, con controlli ancora raggiungibili. Ricerca e comandi secondari occupano meno spazio nella vista telefonica iniziale.

Il dettaglio mostra personalizzazioni, note, pagamento separato e checklist del sacchetto. Escape chiude; focus e posizione della coda tornano al pulsante usato per aprire la comanda. Senza nuovi arrivi, lo scorrimento prima e dopo l’apertura era identico.

## Preparazioni riunite e confezionamento
Tre righe identiche su tre ordini sono state segnate preparate con un comando. Il gruppo è uscito dalla vista aggregata; le tre altre preparazioni con prodotto o note diversi sono rimaste distinte.

Aperto l’ordine #007: riga preparata, checklist ancora incompleta e Segna pronto disabilitato. Verificati prodotto e accessori: Segna pronto abilitato. Il passaggio a pronto non registra un pagamento. Annulla ultimo passaggio riporta alla preparazione. Il dettaglio mantiene lo stato esplicito, distinto da righe preparate e pagamento.

La preferenza è stata disattivata e salvata tramite Gestione → Impostazioni → Cucina: Per quantità scompare. Riattivata e salvata: ricompare. Nel locale principale resta disattivata, secondo il valore iniziale.

## Arrivi, sincronizzazione e connessione
Creato un sedicesimo ordine sintetico mentre il dettaglio #015 era aperto. Il dialogo è rimasto sulla stessa comanda; è comparso il richiamo di un nuovo arrivo e la coda è passata a sedici. Alla fine la comanda aggiuntiva è stata chiusa come prova, mantenendo le quindici originarie. La pagina non apre automaticamente altri ordini.

Nessun errore console nel passaggio finale di attivazione/disattivazione. Fermata l’istanza QA: compare Connessione interrotta, gli ultimi dati restano leggibili e Accetta è disabilitato. L’istanza QA è stata chiusa; quella principale rimane attiva.

## Controlli finali e limiti
TypeScript senza errori, build Vinext finale riuscita, controllo del piano e diff alla chiusura. Regole dei prezzi e isolamento del locale invariati.

I richiami e il suono richiedono la schermata aperta; non sono notifiche push a telefono bloccato. Gli aggiornamenti aggregati passano per singola comanda e non costituiscono una transazione unica: un conflitto arresta la sequenza, segnala gli aggiornamenti riusciti e ricarica. Il collaudo non è una prova con personale reale o dispositivi fisici in cucina. Demo e gestionale completo restano da separare in una fase successiva.
