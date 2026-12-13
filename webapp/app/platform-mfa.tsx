'use client';

import { useState } from 'react';

export default function PlatformMfa() {
  const [factor, setFactor] = useState<{ factorId: string; secret?: string }>();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(action: 'setup' | 'verify') {
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/auth/mfa', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, factorId: factor?.factorId, code }) });
      const data = await response.json() as { factorId?: string; secret?: string; error?: string };
      if (!response.ok) throw new Error(data.error);
      if (action === 'verify') location.reload();
      else if (data.factorId) setFactor({ factorId: data.factorId, secret: data.secret });
      else throw new Error('Configurazione non riuscita.');
    } catch (problem) { setError(problem instanceof Error ? problem.message : 'Verifica non riuscita.'); }
    finally { setBusy(false); }
  }
  return <main className="access-page"><section className="access-card"><h1>Verifica in due passaggi</h1>
    {!factor ? <button className="primary" disabled={busy} onClick={() => void submit('setup')}>Continua con l’autenticatore</button> : <form onSubmit={event => { event.preventDefault(); void submit('verify'); }}>
      {factor.secret ? <p>Aggiungi REBITES nella tua app di autenticazione con la chiave <strong>{factor.secret}</strong>, poi inserisci il codice generato.</p> : <p>Inserisci il codice dell’app di autenticazione.</p>}
      <label>Codice <input value={code} onChange={event => setCode(event.target.value)} inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" minLength={6} maxLength={6} required /></label>
      <button className="primary" disabled={busy} type="submit">Verifica</button>
    </form>}{error && <p role="alert">{error}</p>}
  </section></main>;
}
