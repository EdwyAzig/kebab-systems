# Verifica pre-pilota e interfaccia mobile — 7 dicembre 2026

Intervento locale sul motore comune, attività QA-004. Nessun commit, push o deploy. La pagina commerciale Reflaxel conserva i piani e il modulo già verificati in D43; il servizio al tavolo resta In arrivo.

## Menù sul telefono

- L’avviso ordine resta per 5,5 secondi, poi scende di 36 px e sfuma in 320 ms. Ricompare se cambiano ordine, stato o orario; il polling normale non riavvia il timer. Sul computer resta visibile. Si può chiudere con il pulsante dedicato; I miei ordini resta accessibile.
- Ricerca e categorie Kebab, Combo, Pizze, ecc. sono subito visibili. Scorrendo in basso salgono e si chiudono, recuperando 120 px a 390 px di larghezza; risalendo riappaiono. La ricerca rimane disponibile durante la scrittura. Nessun effetto di questo tipo sul desktop; movimento ridotto rispettato.
- Schede con Personalizza/Scegli e prezzo, barra Vedi carrello. Il kebab singolo si aggiunge dagli ingredienti, con pulsante separato per contorno o bevanda; gli abbinamenti obbligatori restano nel percorso dei combo.
- Kebab e Kebap hanno gli stessi risultati. Senza cipolla suggerisce ricette con un’opzione eliminabile e invita a personalizzare, senza applicare automaticamente esclusioni né dichiarare sicurezza per allergie.
- Riepilogo espandibile Vedi tutte e rimozioni sempre visibili in maiuscolo. Orario di ritiro esatto davanti al conteggio relativo, indirizzo configurato e collegamenti Google/Apple Maps. Se l’indirizzo manca si chiede al gestore di completarlo.
- Rifiutato e motivo leggibili nella scheda dello storico, con Torna al menù. Numero di ritiro uniforme anche nel profilo e nel dialogo di rifiuto.

## Cucina e incasso

- Il server rifiuta il passaggio a Consegnato di un ordine non pagato senza una decisione esplicita. Incassa e conferma ritiro apre una conferma dell’importo: pagamento e ritiro vengono scritti insieme, con verifica della versione. La consegna senza incasso è separata, richiede un motivo di 5–160 caratteri e conserva il debito. I pagamenti online non confermati non si possono forzare come incassati.
- Ogni comanda ha un blocco di salvataggio proprio, compresi i gruppi per quantità. Le altre comande restano utilizzabili. Nella demo Blobs le scritture usano ETag e consistenza strong: due ticket diversi possono riprovare il confronto senza sovrascriversi, mentre una stessa versione concorrente viene rifiutata. Anche creazione e riparazione della numerazione usano scritture condizionali.
- I programmati ricevuti e ancora da confermare compaiono nella coda principale. Confermarli registra la presa visione mantenendoli Ricevuti; restano nei Programmati fino al momento di preparazione. Il badge dei nuovi da confermare deriva dagli ordini, senza sparire solo perché si cambia filtro.
- Testa il suono attiva una prova e ricorda la preferenza sul dispositivo. Restano necessari una schermata aperta e i permessi di riproduzione del browser; non sono notifiche push.
- Telefono con Nuovi / In preparazione / Pronti, ricerca e ordinamento su richiesta. A 390 px il primo ticket passa da circa 512 px a circa 368 px nell’anteprima controllata. Su schermo grande restano le tre colonne. Numeri e rimozioni hanno maggiore rilievo.

## Gestione e presentazione

- Salva bozza conserva il listino su questo dispositivo; Pubblica sul menù aggiorna i dati letti dai clienti. Ogni scheda mostra anche il prezzo attualmente pubblico. Una bozza salvata può essere ripresa o scartata. Non è un archivio bozze condiviso tra dispositivi.
- Esaurito per oggi aggiorna subito la disponibilità e il preventivo server, senza rimuovere la scheda. Si riattiva alla successiva mezzanotte Europe/Rome. La regola vale anche per le bevande collegate ai combo. Pubblicare una vecchia bozza non annulla un esaurito corrente.
- Il server verifica ingredienti e allergeni dei prodotti attivi quando pubblica un menù reale o attiva il locale. Cambiare soltanto i recapiti aziendali non ripubblica le ricette. Modificare ingredienti/opzioni richiede una nuova verifica; la demo conserva le indicazioni illustrative.
- QR demo indipendente spiegato accanto al codice: l’altro telefono non invia comande alla cucina della propria prova. QR invito con etichetta distinta e riferimento alle condizioni di Collabora.

## Controlli eseguiti

- Suite prodotto: 137 test superati; due regressioni concorrenti Blobs con archivio sintetico superate.
- Flusso API locale: 13 gruppi, ordine senza cipolla, idempotenza, versione obsoleta, Ricevuto → Preparazione → Pronto → Consegnato, pagamento al ritiro, override motivato, presa visione del programmato, motivo del rifiuto, esaurito/riattivazione e pubblicazione di una bozza vecchia, isolamento e reset del solo spazio di collaudo.
- Browser: 320/390 px senza overflow orizzontale, categorie e ricerca per esclusioni, Aggiungi dagli ingredienti, riepilogo completo e SENZA CIPOLLA, ordine sintetico #009 fino a Consegnato/Pagato, stato cliente aggiornato, preferenza audio dopo ricarica, bozza 5,50 € con prezzo pubblico 5,00 €, esaurito/riattivazione, rifiuto #007 e motivo nello storico, QR indipendente. Nessun ordine o pagamento reale.
- Avviso: visibile con trasformazione Y=0, nascosto con Y=36 px e opacità zero, menù fermo a Y=147 prima e dopo. Ricerca/categorie: altezza 120 → 0 → 120 durante discesa/risalita; prodotti da Y=268 a Y=148. Verificato anche lo scorrimento verso le bevande.
- TypeScript, build Vinext e verifica del piano eseguiti. La build Next locale non è validata: Turbopack rifiuta il collegamento node_modules esterno al progetto; il tentativo Webpack incontra lo schema cloudflare:workers. Non si modificano hosting o dipendenze per aggirare questi limiti locali. Vinext segnala chunk grandi e un CSS condiviso emesso due volte; build conclusa.

## Ancora necessario prima del pilota reale

Due dispositivi fisici e due locali autenticati, incassi e webhook con account di test dei fornitori, verifica della pubblicazione Netlify/DNS, allergeni e indirizzo reali, condizioni commerciali e controllo del comportamento in perdita di connessione. Nessuna di queste verifiche viene dichiarata completata dai test della demo. QA-001, DEV-008 e PAY-001 conservano il proprio perimetro.
