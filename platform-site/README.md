# Presentazione commerciale separata

Frontend autonomo senza dipendenze aggiuntive, distinto dalla demo del ristorante. Il nome è descrittivo; non viene introdotto un marchio definitivo.

Avviare prima il gestionale sulla porta 5173. Dalla radice del progetto, con Node 22 nel PATH:

```powershell
npm run commerciale
```

Aprire `http://127.0.0.1:5175`. Con il Node incluso nel progetto:

```powershell
& .\.tools\node-x64\node.exe platform-site/server.mjs
```

La porta si può cambiare con `PLATFORM_PORT`; il backend con `PLATFORM_API_ORIGIN`. Il server è un’anteprima locale: accetta solo backend HTTP loopback, inoltra esclusivamente `/api/platform`, controlla Host, Origin e dimensione del corpo e inoltra le richieste a `/api/demo/platform` nello spazio **dimostrativo** separato. Non è un server da esporre in produzione.

Per il collaudo isolato usare porta 5176 e backend `http://127.0.0.1:5174`, con il gestionale avviato con `KEBAB_BUSINESS_QA=1`.

Il link `/?invito=...` mantiene l’attribuzione. Il gestore inserisce i propri dati di prova, sceglie una delle due proposte e registra un interesse. Invii ripetuti con la stessa chiave sono idempotenti. Il modulo registra solo interesse e non invia messaggi. Il pulsante “Configura il tuo locale” apre `/gestione` e conserva l’invito attraverso l’accesso. L’eventuale acquisto avviene separatamente nella gestione, solo dopo la configurazione della piattaforma descritta in [docs/30](../docs/30-piattaforma-pagamenti-accessi.md).

Per una distribuzione reale servono dominio/hosting della presentazione, informativa e condizioni, canale di contatto, protezioni anti-spam/identità verificate e fatturazione. Il backend richiede un `PLATFORM_SCOPE_ID` configurato; le richieste pubbliche sono chiuse salvo esplicita configurazione `PLATFORM_LEADS_ENABLED=1`. `PLATFORM_SITE_ORIGIN` individua il sito commerciale e la sua origine autorizzata. Non abilitare l’apertura prima di aver completato i requisiti descritti in `docs/27-ricerca-profilo-inviti-offerta.md`.
