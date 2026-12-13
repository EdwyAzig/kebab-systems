'use client';

import { useState } from 'react';
import { UsersRound } from 'lucide-react';

export default function KitchenAccess() {
  const [accounts, setAccounts] = useState<string[]>([]);
  const [id, setId] = useState('');
  const [link, setLink] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function load() {
    setMessage('');
    try {
      const response = await fetch('/api/venue?area=staff', { cache: 'no-store' });
      const data = await response.json() as { accounts?: string[]; link?: string; error?: string };
      if (!response.ok || !data.accounts || !data.link) throw new Error(data.error ?? 'Accessi non disponibili.');
      setAccounts(data.accounts);
      setLink(data.link);
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Accessi non disponibili.'); }
  }

  async function update(accountId: string, enabled: boolean) {
    setBusy(true);
    setMessage('');
    try {
      const response = await fetch('/api/venue', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'kitchen-access', accountId, enabled }) });
      const data = await response.json() as { accounts?: string[]; error?: string };
      if (!response.ok || !data.accounts) throw new Error(data.error ?? 'Accesso non aggiornato.');
      setAccounts(data.accounts);
      if (enabled) setId('');
      setMessage(enabled ? 'Accesso cucina attivato.' : 'Accesso cucina revocato.');
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Accesso non aggiornato.'); }
    finally { setBusy(false); }
  }

  return <details className="venue-controls" onToggle={event => { if (event.currentTarget.open) void load(); }}>
    <summary><UsersRound size={20} /><span>Personale</span></summary>
    <div>
      <strong>Accessi cucina</strong>
      <p>Usa l’ID di un account individuale fornito da REBITES.</p>
      <form onSubmit={event => { event.preventDefault(); void update(id.trim(), true); }}>
        <label>ID account <input value={id} onChange={event => setId(event.target.value)} required minLength={36} maxLength={36} spellCheck={false} /></label>
        <button type="submit" disabled={busy || !link}>Abilita accesso</button>
      </form>
      {link && <button type="button" onClick={() => void navigator.clipboard.writeText(link).then(() => setMessage('Link cucina copiato.')).catch(() => setMessage(link))}>Copia link cucina</button>}
      {accounts.map(account => <div key={account}><small>{account}</small><button type="button" disabled={busy} onClick={() => void update(account, false)}>Revoca accesso</button></div>)}
      {message && <p role="status">{message}</p>}
    </div>
  </details>;
}
