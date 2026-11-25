# Lavorazione e calendario

Lavorare per risultati dimostrabili. La fonte dello stato è `planning/backlog.json`: ogni attività contiene un risultato atteso, dipendenze, criteri di accettazione ed evidenza. Questo evita di confondere una schermata disegnata con un flusso realmente collaudato.

## Ciclo di lavoro

1. Eseguire `npm run stato` e scegliere la prima attività disponibile della milestone corrente.
2. Portarla da `todo` a `doing` e annotare la data di aggiornamento nel backlog. Tenere una sola attività tecnica in corso per persona.
3. Implementare un risultato verificabile e provare i casi di accettazione. Per cambiamenti grafici confrontare desktop e telefono con il riferimento.
4. Passare a `review` quando il risultato è pronto per il controllo. Dopo la verifica portare a `done`, indicando in `evidence` file e controlli effettivamente eseguiti.
5. Eseguire `npm run verifica` e aggiornare le decisioni se cambiano comportamento o perimetro.

Usare `blocked` per un'attività che richiede una dipendenza esterna concreta e compilare `blocker`. Le dipendenze tecniche non completate rendono un'attività non disponibile, senza doverla marcare manualmente come bloccata. Il comando di stato è in sola lettura: le modifiche al backlog avvengono nel JSON.

## Milestone e obiettivi temporali

| Milestone | Obiettivo proposto | Risultato da dimostrare |
| --- | --- | --- |
| M0 Impostazione | 24 novembre 2026 | Requisiti, design, attività e materiale operativo consultabili |
| M1 Demo completa | 25–29 novembre 2026 | Configura, ordina, ricevi in cucina, segna pronto e ritira |
| M2 Pilota affidabile | 30 novembre–6 dicembre 2026 | Più dispositivi, dati separati, pagamenti di test e recupero dagli errori |
| M3 Attivazione piloti | 7–13 dicembre 2026 | 10–15 presentazioni e tre locali interessati; attivazione solo dopo collaudo |
| M4 Valutazione | Dicembre 2026–gennaio 2027 | Trenta giorni per ogni locale e scelta esplicita sulla prosecuzione |

Le date sono obiettivi di pianificazione, non promesse di disponibilità. Una prova iniziata il 10 dicembre termina dopo 30 giorni completi, il 9 gennaio alla stessa ora. Una prova iniziata il 15 dicembre termina il 14 gennaio. Gennaio non accorcia la prova.

## Sequenza della demo

DEV-001 imposta l'applicazione, DEV-002 il catalogo e DEV-003 il configuratore. DEV-004 realizza carrello e ritiro; DEV-005 centralizza prezzi e ordini. DEV-006 aggiunge cucina e aggiornamenti al cliente. DEV-007 completa menu ed esauriti; QA-001 verifica il percorso intero. Pagamenti e isolamento dei locali seguono in M2.

Il materiale per presentare l'offerta può essere preparato mentre si sviluppa la demo. L'attivazione di ordini reali dipende da M2 e dal controllo operativo del singolo locale.

## Criterio di completamento

Un'attività è conclusa quando soddisfa i propri criteri, non rompe il percorso esistente e ha un'evidenza leggibile. Per le interfacce includere almeno una verifica su telefono e una sul dispositivo usato dal personale. Per le regole ordini verificare totale, opzioni, esauriti, duplicati e transizioni. Le prove automatiche devono coprire regole e rischi concreti; le verifiche visive devono coprire il layout.

Una milestone si considera completata soltanto quando tutte le sue attività sono `done`. Il collaudo non viene sostituito dal controllo di coerenza del backlog.

## Problemi e priorità

| Priorità | Esempi | Trattamento |
| --- | --- | --- |
| P0 | Dati di un altro locale, importo errato, ordine perso o duplicato | Fermare l'attivazione interessata e correggere prima di procedere |
| P1 | Ordine non aggiornato, personalizzazione illeggibile, checkout bloccato | Correggere prima del pilota |
| P2 | Rifiniture, filtri secondari, richieste nuove | Inserire nel backlog successivo senza allargare la demo |

Durante la prova registrare i problemi con `operations/templates/feedback.md`. Per ogni aggiornamento al locale riportare cosa cambia e come riconoscere il risultato. Se il locale non riesce a usare gli ordini, sospendere il canale online e concordare una modalità alternativa con il personale.
