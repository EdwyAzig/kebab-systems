'use client';

import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, UserRound } from 'lucide-react';
import { apiUrl } from './api-url';

type Account = { authenticated: boolean; email?: string | null };

export default function CheckoutAccount({ onChange }: { onChange: (authenticated: boolean) => void }) {
  const [account, setAccount] = useState<Account | null>(null);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const codeInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    void fetch(apiUrl('customer-auth'), { signal: controller.signal }).then(async response => {
      if (!response.ok) throw new Error();
      const current: Account = await response.json();
      setAccount(current);
      onChange(current.authenticated);
    }).catch(() => {
      if (controller.signal.aborted) return;
      setAccount({ authenticated: false });
    });
    return () => controller.abort();
  }, [onChange]);

  useEffect(() => { if (sent) codeInput.current?.focus(); }, [sent]);

  async function submit(action: 'send' | 'verify' | 'logout') {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const response = await fetch(apiUrl('customer-auth'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(action === 'logout' ? { action } : { action, email, ...(action === 'verify' ? { code } : {}) }),
      });
      const result = await response.json() as Account & { error?: string };
      if (!response.ok) throw new Error(result.error ?? 'Accesso non disponibile. Riprova.');
      if (action === 'send') {
        setSent(true);
        setCode('');
        codeInput.current?.focus();
      } else {
        setAccount(result);
        onChange(result.authenticated);
        setSent(false);
        setCode('');
      }
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Accesso non disponibile. Riprova.');
    } finally { setBusy(false); }
  }

  return <section className="checkout-section checkout-customer-account" id="checkout-customer-account">
    <h2 className="checkout-section-title"><UserRound size={18} aria-hidden="true" /> Il tuo account</h2>
    <p>Per ordinare birra serve un account. Porta un documento al ritiro per il controllo della maggiore età.</p>
    {!account ? <p role="status">Controllo dell’accesso…</p> : account.authenticated ? (
      <div className="checkout-account-actions">
        <p role="status"><CheckCircle2 size={17} aria-hidden="true" /> Email verificata · {account.email}</p>
        <button type="button" className="text-button" disabled={busy} onClick={() => void submit('logout')}>Esci</button>
      </div>
    ) : sent ? <>
      <p role="status">Inserisci il codice inviato a <strong>{email.trim()}</strong>.</p>
      <label className="field">
        <span className="field-label">Codice email</span>
        <input ref={codeInput} inputMode="numeric" autoComplete="one-time-code" maxLength={10} value={code}
          onChange={event => setCode(event.target.value.replace(/\D/g, ''))}
          onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); if (code.length >= 6) void submit('verify'); } }} />
      </label>
      <div className="checkout-account-actions">
        <button type="button" className="primary" disabled={busy || code.length < 6} onClick={() => void submit('verify')}>Verifica e accedi</button>
        <button type="button" className="text-button" disabled={busy} onClick={() => void submit('send')}>Invia di nuovo</button>
        <button type="button" className="text-button" disabled={busy} onClick={() => { setSent(false); setError(''); }}>Cambia email</button>
      </div>
    </> : <>
      <label className="field">
        <span className="field-label">Email</span>
        <input type="email" autoComplete="email" maxLength={150} value={email} onChange={event => setEmail(event.target.value)}
          onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); if (email.trim()) void submit('send'); } }} />
      </label>
      <button type="button" className="primary" disabled={busy || !email.trim()} onClick={() => void submit('send')}>{busy ? 'Invio in corso…' : 'Continua con email'}</button>
    </>}
    {error && <p className="error-text" role="alert">{error}</p>}
  </section>;
}
