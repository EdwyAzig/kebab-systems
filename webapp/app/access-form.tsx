'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, ChefHat, Eye, EyeOff, PackageCheck, ShoppingBag, Utensils } from 'lucide-react';
import './access-form.css';

const defaultDestination = '/gestione';
const failedLogin = 'Accesso non disponibile. Riprova tra poco.';
const requestAccessUrl = 'https://reflaxel.com/rebites';
type AccessMode = 'login' | 'recover' | 'reset' | 'resend';

function requestedDestination() {
  const next = new URLSearchParams(window.location.search).get('returnTo');
  if (next && /^\/(?:demo|gestione|piattaforma|locale\/[a-z0-9-]+)(?:\?|$)/.test(next) && !next.includes('\\')) return next;
  return defaultDestination;
}

export default function AccessForm({ entry = false, initialMode = 'login', expiredLink = false }: { entry?: boolean; initialMode?: AccessMode; expiredLink?: boolean }) {
  const [mode, setMode] = useState<AccessMode>(initialMode);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(expiredLink ? 'Il link è scaduto o è stato aperto in un altro browser. Chiedine uno nuovo.' : '');
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [collaboration, setCollaboration] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const previousMode = useRef(mode);

  useEffect(() => {
    if (!entry) setCollaboration(requestedDestination().startsWith('/demo'));
  }, [entry]);

  useEffect(() => {
    if (previousMode.current === mode) return;
    previousMode.current = mode;
    heading.current?.focus();
  }, [mode]);

  const titles = {
    login: collaboration ? 'Accedi per collaborare' : 'Accedi a REBITES',
    recover: 'Recupera la password',
    reset: 'Scegli una nuova password',
    resend: 'Ricevi una nuova conferma',
  };
  const descriptions = {
    login: collaboration ? 'Accedi per presentare REBITES ai locali e ritrovare i tuoi inviti.' : 'Entra nella gestione del tuo locale.',
    recover: 'Ti invieremo un link. Aprilo nello stesso browser in cui lo richiedi.',
    reset: 'Usa almeno 10 caratteri.',
    resend: 'Inserisci l’email usata per registrarti.',
  };
  const submitLabels = { login: 'Accedi', recover: 'Invia link', reset: 'Salva password', resend: 'Invia conferma' };
  const needsEmail = mode !== 'reset';
  const needsPassword = mode === 'login' || mode === 'reset';

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError('');
    setMessage('');
    if (mode === 'reset' && password !== confirmation) {
      setError('Le due password non coincidono.');
      return;
    }
    setBusy(true);

    try {
      const response = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: mode, ...(needsEmail ? { email: email.trim() } : {}), ...(needsPassword ? { password } : {}) }),
      });
      const result = await response.json() as { ok?: boolean; error?: string };
      if (!response.ok || !result.ok) {
        setError(result.error || failedLogin);
        return;
      }

      if (mode === 'recover') {
        setMessage('Se esiste un account per questa email, riceverai un link. Controlla anche lo spam.');
        return;
      }

      if (mode === 'resend') {
        setMessage('Se la conferma è ancora in sospeso, riceverai una nuova email. Controlla anche lo spam.');
        return;
      }

      if (mode === 'reset') {
        window.history.replaceState(null, '', '/accedi');
        changeMode('login');
        setMessage('Password aggiornata. Accedi con quella nuova.');
        return;
      }

      window.location.assign(entry ? defaultDestination : requestedDestination());
    } catch {
      setError(failedLogin);
    } finally {
      setBusy(false);
    }
  }

  function changeMode(next: AccessMode) {
    setMode(next);
    setPassword('');
    setConfirmation('');
    setPasswordVisible(false);
    setError('');
    setMessage('');
  }

  return (
    <main className="rebites-auth">
      <div className="rebites-auth-frame">
        {!entry && (
          <a className="rebites-auth-back" href={collaboration ? '/demo?area=collabora' : '/'}>
            <ArrowLeft size={17} aria-hidden="true" />{collaboration ? 'Torna alla demo' : 'Pagina di accesso'}
          </a>
        )}
        <section className="rebites-auth-card" aria-labelledby="rebites-auth-title">
          <div className="rebites-auth-brand" aria-hidden="true">
            <span className="rebites-auth-mark"><Utensils size={22} strokeWidth={2} /></span>
            <span>RE<span>BITES</span></span>
          </div>
          <header>
            <h1 id="rebites-auth-title" ref={heading} tabIndex={-1}>{titles[mode]}</h1>
            <p>{descriptions[mode]}</p>
          </header>
          <form onSubmit={submit} aria-busy={busy}>
            {needsEmail && <div className="rebites-auth-field">
              <label htmlFor="rebites-email">Email</label>
              <input id="rebites-email" name="email" type="email" autoComplete="username" required maxLength={150} value={email} onChange={event => setEmail(event.target.value)} />
            </div>}
            {needsPassword && <div className="rebites-auth-field">
              <div className="rebites-auth-field-top">
                <label htmlFor="rebites-password">{mode === 'reset' ? 'Nuova password' : 'Password'}</label>
                {mode === 'login' && <button className="rebites-auth-link" type="button" disabled={busy} onClick={() => changeMode('recover')}>Password dimenticata?</button>}
              </div>
              <div className="rebites-auth-password">
                <input id="rebites-password" name="password" type={passwordVisible ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} autoCapitalize="none" spellCheck={false} required minLength={mode === 'login' ? 1 : 10} maxLength={200} value={password} onChange={event => setPassword(event.target.value)} />
                <button type="button" className="rebites-auth-visibility" aria-controls="rebites-password" aria-label={passwordVisible ? 'Nascondi password' : 'Mostra password'} onClick={() => setPasswordVisible(value => !value)}>
                  {passwordVisible ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
                </button>
              </div>
            </div>}
            {mode === 'reset' && <div className="rebites-auth-field">
              <label htmlFor="rebites-confirm-password">Conferma nuova password</label>
              <input id="rebites-confirm-password" name="confirmPassword" type="password" autoComplete="new-password" required minLength={10} maxLength={200} value={confirmation} onChange={event => setConfirmation(event.target.value)} />
            </div>}
            {error && <p className="rebites-auth-error" role="alert">{error}</p>}
            {message && <p className="rebites-auth-message" role="status">{message}</p>}
            <button type="submit" className="rebites-auth-submit" disabled={busy}>
              <span>{busy ? 'Attendi…' : submitLabels[mode]}</span>
              <ArrowRight size={19} aria-hidden="true" />
            </button>
          </form>
          <div className="rebites-auth-options">
            {mode === 'login' ? (
              <p>Non hai un account? <a className="rebites-auth-link" href={requestAccessUrl}>Richiedi accesso</a></p>
            ) : (
              <button className="rebites-auth-link" type="button" disabled={busy} onClick={() => changeMode('login')}>Torna all’accesso</button>
            )}
            {collaboration && <a className="rebites-auth-link" href="/demo?area=collabora">Apri la demo</a>}
            <details className="rebites-auth-help">
              <summary>Problemi di accesso?</summary>
              <p>Se manca l’email di conferma, controlla lo spam o chiedine un’altra.</p>
              <button className="rebites-auth-link" type="button" disabled={busy} onClick={() => changeMode('resend')}>Invia di nuovo la conferma</button>
              <p>Se il problema continua, scrivi a <a href="mailto:info.reflaxel@gmail.com?subject=Assistenza%20accesso%20REBITES">info.reflaxel@gmail.com</a>. Indica l’email dell’account e il messaggio che vedi. Tieni la password riservata.</p>
            </details>
          </div>
        </section>
      </div>
      <div className="rebites-auth-visual" aria-hidden="true">
        <div className="rebites-auth-scene">
          <div className="rebites-auth-menu-preview">
            <div className="rebites-auth-preview-label"><Utensils size={16} /> Menù</div>
            <div className="rebites-auth-menu-photo" />
            <div className="rebites-auth-preview-product">
              <span><strong>Kebap</strong><small>5,00 €</small></span>
              <span className="rebites-auth-preview-bag"><ShoppingBag size={18} /></span>
            </div>
          </div>
          <div className="rebites-auth-order-track track-to-kitchen"><span /></div>
          <div className="rebites-auth-order-track track-to-pickup"><span /></div>
          <div className="rebites-auth-kitchen-preview">
            <div className="rebites-auth-preview-label"><ChefHat size={17} /> Cucina <span>#018</span></div>
            <strong>1 × Kebap</strong>
            <span className="rebites-auth-preview-status"><i /> In preparazione</span>
            <div className="rebites-auth-preview-progress"><span /></div>
          </div>
          <div className="rebites-auth-pickup-preview">
            <span className="rebites-auth-pickup-icon"><PackageCheck size={23} /></span>
            <span><strong>Pronto al ritiro</strong><small>Ordine #018</small></span>
          </div>
        </div>
      </div>
    </main>
  );
}
