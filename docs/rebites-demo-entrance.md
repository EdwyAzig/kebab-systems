# Ingresso animato della demo REBITES

La demo su https://bites.reflaxel.com/demo usa la stessa illustrazione vettoriale di Reflaxel: telefono, ordine, confezione e cucina. La pagina e il fallback di caricamento mostrano l’animazione. Il contenuto sottostante resta escluso dalla tastiera e dai lettori di schermo fino alla prima risposta della lettura dati iniziale. La risposta di errore conclude ugualmente l’ingresso e rende accessibile il messaggio del prodotto. Gli aggiornamenti periodici e i cambi vista non riaprono l’animazione.

La dissolvenza finale dura 420 ms. La preferenza di movimento ridotto ferma i movimenti e rimuove l’attesa di uscita. Dopo 12 secondi compare un collegamento per riaprire la demo. Non vengono simulati percentuali di avanzamento, pagamenti, ordini o account reali.

La modifica è preparata su una copia pulita del ramo pubblicato: le altre modifiche locali del progetto originale restano intatte.

## Verifica del 9 dicembre 2026

TypeScript completato e build Next.js riuscita. La verifica locale usa Webpack con lo stesso stub Cloudflare della configurazione Netlify; la configurazione originale è ripristinata e non fa parte della modifica. In browser: dati iniziali trattenuti e poi rilasciati, interfaccia inizialmente inerte e poi utilizzabile, viewport 320 px senza overflow, movimento ridotto, collegamento dopo 12 secondi e risposta API 503 accessibile. Sono stati usati dati sintetici con nessun ordine o account reale creato. Il collegamento di ripetizione conserva l’URL corrente.
