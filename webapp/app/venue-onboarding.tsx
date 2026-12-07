'use client';
import { useEffect, useState } from 'react';
import { Check, MapPin, Phone, Store } from 'lucide-react';
import './workspace-access.css';
export default function VenueOnboarding({domain}:{domain?:string}) {
  const [slug,setSlug]=useState('');
  useEffect(() => { const token = new URL(location.href).searchParams.get('invito'); if (token && /^[a-f0-9]{64}$/.test(token)) sessionStorage.setItem('kebab-merchant-invite', token); }, []);
  const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(''); const values = Object.fromEntries(new FormData(event.currentTarget));
    try { const response = await fetch('/api/venue', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(values) }); const data = await response.json() as { error?: string }; if (!response.ok) throw new Error(data.error); location.assign('/gestione'); }
    catch (error) { setError(error instanceof Error ? error.message : 'Creazione non riuscita.'); } finally { setBusy(false); }
  }
  return <main className="workspace-access"><section className="access-card"><span className="access-symbol"><Store size={32} /></span><h1>Il tuo locale</h1><p>Il sito si configura da qui. Nessun file da modificare.</p><form onSubmit={submit}><label><span><Store size={18} />Nome</span><input name="name" required minLength={2} maxLength={80} autoComplete="organization" /></label><label><span>Indirizzo del sito</span><input name="slug" onChange={event=>setSlug(event.target.value)} required pattern="[a-z0-9][a-z0-9-]{1,46}[a-z0-9]" minLength={3} maxLength={48} placeholder="il-tuo-kebab" autoCapitalize="none" autoCorrect="off" /><small>{domain?`${slug||'il-tuo-kebab'}.${domain}`:`/locale/${slug||'il-tuo-kebab'}`}</small></label><div className="access-fields"><label><span><MapPin size={18} />Indirizzo e civico</span><input name="address" autoComplete="street-address" required maxLength={150} /></label><label><span>Città</span><input name="city" autoComplete="address-level2" required maxLength={80} /></label></div><label><span><Phone size={18} />Telefono del locale</span><input name="phone" type="tel" autoComplete="tel" required maxLength={30} /></label>{error && <p className="error-text" role="alert">{error}</p>}<button className="primary" disabled={busy}><Check size={19} />{busy ? 'Creazione…' : 'Crea il mio spazio'}</button><small>Parti con un menù vuoto e gli ordini in pausa. Aggiungi i tuoi prodotti prima di aprire.</small></form></section></main>;
}
