'use client';
import { useEffect, useState } from 'react';
import { ArrowLeft, KeyRound, Mail, Store, UserPlus } from 'lucide-react';
import './workspace-access.css';
export default function AccessForm() {
  const [signup, setSignup] = useState(false); const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [message, setMessage] = useState('');
  const [email, setEmail] = useState(''); const [password, setPassword] = useState('');
  const [collaboration, setCollaboration] = useState(false);
  useEffect(() => { setCollaboration(new URL(location.href).searchParams.get('returnTo')?.startsWith('/demo') ?? false); }, []);
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError(''); setMessage('');
    try { const response = await fetch('/api/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: signup ? 'signup' : 'login', email, password }) }); const result = await response.json() as { error?: string; confirmEmail?: boolean }; if (!response.ok) throw new Error(result.error);
      if (result.confirmEmail) { setMessage('Conferma la tua email, poi accedi con la password.'); setSignup(false); setPassword(''); }
      else { const next = new URL(location.href).searchParams.get('returnTo'); location.assign(next && /^\/(?:demo|gestione|piattaforma|locale\/[a-z0-9-]+)(?:\?|$)/.test(next) && !next.includes('\\') ? next : '/gestione'); }
    } catch (error) { setError(error instanceof Error ? error.message : 'Accesso non riuscito.'); } finally { setBusy(false); }
  }
  return <main className="workspace-access"><a className="access-back" href={collaboration ? '/demo?area=collabora' : '/'}><ArrowLeft size={18} />{collaboration ? 'Demo' : 'Inizio'}</a><section className="access-card"><span className="access-symbol"><Store size={32} /></span><h1>{collaboration ? signup ? 'Crea il tuo profilo' : 'Accedi per collaborare' : signup ? 'Crea il tuo accesso' : 'Bentornato'}</h1><p>{collaboration ? 'Presenta il servizio ai locali e ritrova i tuoi inviti da ogni dispositivo.' : signup ? 'Un accesso per il tuo locale e i tuoi ordini.' : 'Entra nel tuo spazio.'}</p><form onSubmit={submit}><label><span><Mail size={18} />Email</span><input type="email" autoComplete="email" required maxLength={150} value={email} onChange={event => setEmail(event.target.value)} /></label><label><span><KeyRound size={18} />Password</span><input type="password" autoComplete={signup ? 'new-password' : 'current-password'} required minLength={signup ? 10 : 1} maxLength={200} value={password} onChange={event => setPassword(event.target.value)} /></label>{error && <p className="error-text" role="alert">{error}</p>}{message && <p role="status">{message}</p>}<button className="primary" disabled={busy}>{signup ? <UserPlus size={19} /> : <KeyRound size={19} />}{busy ? 'Attendi…' : signup ? 'Registrati' : 'Accedi'}</button></form><button className="text-button" onClick={() => { setSignup(value => !value); setError(''); }}>{signup ? 'Ho già un account' : 'Crea un account'}</button><a className="access-demo-link" href="/demo">Vuoi solo provarlo? Apri la demo</a></section></main>;
}
