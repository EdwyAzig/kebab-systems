'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, ChevronDown, Copy, Gift, Heart, House, Plus, RefreshCw, ShoppingBag, Star, Store, Trash2, UserRound, Utensils } from 'lucide-react';
import { euro } from '../lib/catalog';
import type { Settings } from '../lib/catalog';
import type { CartLine, Order } from '../lib/domain';
import { priceLine } from '../lib/domain';
import { businessSettings } from '../lib/business-settings';
import { businessApi } from './business-client';
import type { CustomerData } from './business-client';
import { Notice, Section, SettingField } from './business-ui';
import CustomerInvites from './customer-invites';
import './customer-account.css';

export type AccountSection = 'overview' | 'orders' | 'favorites' | 'rewards' | 'invites' | 'preferences';
const sections = [
  { id: 'overview', label: 'Panoramica', mobileLabel: 'Inizio', icon: House }, { id: 'orders', label: 'Ordini', mobileLabel: 'Ordini', icon: ShoppingBag },
  { id: 'favorites', label: 'Preferiti', mobileLabel: 'Preferiti', icon: Heart }, { id: 'rewards', label: 'Punti e buoni', mobileLabel: 'Premi', icon: Gift },
  { id: 'invites', label: 'Invita un locale', mobileLabel: 'Invita', icon: Store }, { id: 'preferences', label: 'Preferenze', mobileLabel: 'Dati', icon: UserRound },
] as const;
const orderLabels = { received: 'Ricevuto', preparing: 'In preparazione', ready: 'Pronto al ritiro', collected: 'Ritirato', rejected: 'Rifiutato' };
export default function CustomerAccount({ settings, initialSection = 'overview', onBack, onReorder, onFavorite }: { settings: Settings; initialSection?: AccountSection; onBack: () => void; onReorder: (order: Order) => void; onFavorite: (line: CartLine) => void }) {
  const [data, setData] = useState<CustomerData | null>(null);
  const [loading, setLoading] = useState(true); const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(''); const [error, setError] = useState('');
  const [name, setName] = useState(''); const [marketing, setMarketing] = useState(false);
  const [now, setNow] = useState(0);
  const [section, setSection] = useState<AccountSection>(initialSection); const initialized = useRef(false);
  const config = businessSettings(settings);
  const refresh = useCallback(async () => {
    try { const next = await businessApi<CustomerData>(); setData(next); setNow(Date.now()); if (!initialized.current) { setName(next.profile?.name ?? ''); setMarketing(next.profile?.consentMarketing ?? false); initialized.current = true; } setError(''); }
    catch (error) { setError(error instanceof Error ? error.message : 'Profilo non disponibile.'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => {
    let active = true;
    businessApi<CustomerData>().then(next => { if (!active) return; setData(next); setNow(Date.now()); setName(next.profile?.name ?? ''); setMarketing(next.profile?.consentMarketing ?? false); initialized.current = true; }).catch(error => { if (active) setError(error instanceof Error ? error.message : 'Profilo non disponibile.'); }).finally(() => { if (active) setLoading(false); });
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => { active = false; clearInterval(timer); };
  }, []);
  async function action(type: string, values: Record<string, unknown>, success: string) {
    setBusy(true); setError(''); setMessage('');
    try { await businessApi(type, values); await refresh(); setMessage(success); return true; }
    catch (error) { setError(error instanceof Error ? error.message : 'Operazione non riuscita.'); return false; }
    finally { setBusy(false); }
  }
  async function copy(text: string) { try { await navigator.clipboard.writeText(text); setMessage('Copiato.'); } catch { setError('Copia non disponibile. Seleziona e copia il collegamento o il codice mostrato.'); } }
  const favorites = data?.profile?.favorites.filter(item => item.ownerId === data.ownerId) ?? [];
  const usableRewards = data?.rewards.filter(r => !r.revokedAt && !r.usedByKey && Date.parse(r.expiresAt) > now) ?? [];
  const orders = [...(data?.orders ?? [])].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  const latest = orders[0];
  const availableSections = sections.filter(item => item.id !== 'invites' || config.referrals.enabled);
  function navigate(next: AccountSection) { setSection(next); setMessage(''); }
  const preferences = <Section title={data?.profile ? 'Le tue preferenze' : 'Cominciamo dal tuo nome'} description={data?.mode === 'demo' ? 'Usa un nome di prova: il profilo della demo è condiviso.' : 'Il nome aiuta il locale a riconoscerti al ritiro.'}><form className="account-preferences" onSubmit={event => { event.preventDefault(); void action('profile', { name, consentMarketing: marketing }, 'Preferenze salvate.'); }}><SettingField label="Nome per il ritiro"><input autoComplete="given-name" required maxLength={50} value={name} onChange={event => setName(event.target.value)} placeholder="Come ti chiami?" /></SettingField><label className="business-check"><input type="checkbox" checked={marketing} onChange={event => setMarketing(event.target.checked)} /><span>Vorrei ricevere offerte del locale quando il servizio sarà disponibile. Facoltativo.</span></label><button className="primary" disabled={busy || !name.trim()}>{busy ? 'Salvataggio…' : data?.profile ? 'Salva preferenze' : data?.mode === 'demo' ? 'Crea profilo di prova' : 'Crea profilo'}</button><p className="account-muted">Puoi ordinare anche senza un profilo. Il consenso alle offerte è separato.</p></form></Section>;
  return <section className="customer-account business-page account-hub">
    <button className="text-button" onClick={onBack}><ArrowLeft size={19} />Menù</button>
    <header className="account-hero"><span className="account-avatar">{data?.profile?.name.slice(0, 1).toLocaleUpperCase('it') || <UserRound size={30} />}</span><div><span className="account-kicker">IL TUO SPAZIO · {settings.name}</span><h1>{data?.profile ? `Ciao, ${data.profile.name}` : 'Le cose buone si ricordano.'}</h1><p>I tuoi ordini, preferiti e premi.</p></div></header>
    {data?.mode === 'demo' && <details className="account-demo"><summary><span>DEMO</span><strong>Profilo di prova</strong><ChevronDown size={17} aria-hidden="true" /></summary><p>Identità condivisa e buoni di prova. L’accesso personale tra locali diversi è ancora da collegare.</p></details>}
    {error && <div className="business-inline-error" role="alert">{error}<button className="text-button" disabled={busy} onClick={() => void refresh()}>Riprova caricamento</button></div>}
    {message && <p className="business-success" role="status">{message}</p>}
    {loading ? <p role="status">Caricamento del profilo…</p> : !data ? <button className="secondary" onClick={() => void refresh()}><RefreshCw size={17} />Ricarica profilo</button> : !config.accounts.enabled ? <Notice>Il locale ha disattivato il profilo cliente. Puoi continuare a ordinare dal menù.</Notice> : !data.profile && data.mode !== 'demo' && !data.authenticated ? <section className="account-start-card"><span><UserRound size={32} /></span><h2>Il tuo profilo</h2><a className="primary" href={data.signInPath ?? '/accedi'}><UserRound size={19} />Accedi o registrati</a><button className="text-button" onClick={onBack}>Continua senza account</button></section> : !data.profile ? <div className="account-onboarding">{preferences}<aside><Gift size={36} /><h2>Un posto per le tue abitudini.</h2><p>Ritrova gli ordini e salva le configurazioni che ti piacciono. Se attivati dal locale, trovi qui anche punti e inviti.</p>{initialSection === 'invites' && <p>Attiva il profilo per registrare il locale che vuoi presentare e seguire il premio.</p>}</aside></div> : <>
      <nav className={`account-mobile-navigation${availableSections.length === 5 ? ' has-five' : ''}`} aria-label="Sezioni del profilo">{availableSections.map(item => {
        const count = item.id === 'orders' ? orders.length : item.id === 'favorites' ? favorites.length : item.id === 'rewards' ? usableRewards.length : 0;
        return <button key={item.id} type="button" aria-label={`${item.label}${count ? `: ${count}` : ''}`} aria-current={section === item.id ? 'page' : undefined} onClick={() => navigate(item.id)}>{section === item.id && <Check className="account-nav-check" size={12} aria-hidden="true" />}<item.icon className="account-nav-icon" size={27} strokeWidth={1.8} aria-hidden="true" /><span>{item.mobileLabel}</span>{count > 0 && <b className="account-nav-count" aria-hidden="true">{count}</b>}</button>;
      })}</nav>
      <nav className="account-tabs" aria-label="Sezioni del profilo">{availableSections.map(item => <button key={item.id} aria-current={section === item.id ? 'page' : undefined} onClick={() => navigate(item.id)}><item.icon size={18} /><span>{item.label}</span>{item.id === 'rewards' && usableRewards.length > 0 && <b>{usableRewards.length}</b>}</button>)}</nav>
      {section === 'overview' && <>
        <div className="account-stats"><button onClick={() => setSection('orders')}><ShoppingBag size={21} /><strong>{orders.length}</strong><span>Ordini</span></button><button onClick={() => setSection('favorites')}><Heart size={21} /><strong>{favorites.length}</strong><span>Preferiti</span></button><button onClick={() => setSection('rewards')}><Gift size={21} /><strong>{usableRewards.length}</strong><span>Buoni</span></button></div>
        <div className="account-overview-grid">{latest ? <Section title="Ultimo ordine"><article className="account-recent"><span className="account-kicker">ULTIMO ORDINE · {new Date(latest.createdAt).toLocaleDateString('it-IT')}</span><h3>{latest.lines.map(line => `${line.quantity}× ${line.name}`).join(', ')}</h3><div><span>{orderLabels[latest.status]}</span><strong>{euro(latest.totalCents)}</strong></div><button className="primary" onClick={() => onReorder(latest)}><RefreshCw size={18} aria-hidden="true" />Riordina</button><small>Controllerai disponibilità e prezzi prima di confermare.</small></article></Section> : <section className="account-start-card"><span><Utensils size={32} aria-hidden="true" /></span><h2>Cosa ti va?</h2><button className="primary" onClick={onBack}><Utensils size={19} aria-hidden="true" />Apri il menù</button></section>}
        {config.referrals.enabled && <aside className="account-invite-banner"><span className="account-gift"><Gift size={32} aria-hidden="true" /></span><h2>Un menù in regalo</h2><p>Presenta un locale: fino a <strong>{euro(config.referrals.rewardCents)}</strong> dopo {config.referrals.paidMonths} mensilità pagate e verificate del gestionale.</p><button className="primary" onClick={() => navigate('invites')}><Store size={19} aria-hidden="true" />Invita un locale</button></aside>}</div>
      </>}
      {section === 'preferences' && preferences}
      {section === 'favorites' && <Section title="Preferiti"><div className="customer-favorites">{favorites.map(item => { let available = true; let price = 0; try { price = priceLine(settings, item.line).totalCents; } catch { available = false; } return <article key={item.id}><Heart size={20} /><div><strong>{item.title}</strong><small>{item.venueName}</small><span>{available ? euro(price) : 'Da riconfigurare: prodotto o opzioni non disponibili'}</span></div><button className="secondary" disabled={busy || !available} onClick={() => onFavorite(item.line)}><Plus size={18} aria-hidden="true" />Aggiungi</button><button className="icon-button" disabled={busy} aria-label={`Rimuovi preferito ${item.title}`} onClick={() => void action('favorite', { removeId: item.id }, 'Preferito rimosso.')}><Trash2 size={17} /></button></article>; })}</div>{!favorites.length && <div className="account-empty"><Heart size={30} /><h3>Nessun preferito</h3><p>Salva un piatto dai tuoi ordini.</p><button className="secondary" onClick={() => setSection('orders')}><ShoppingBag size={18} aria-hidden="true" />Vai agli ordini</button></div>}</Section>}
      {section === 'orders' && <Section title="Ordini">{orders.length ? <div className="customer-account-orders">{orders.map(order => <article key={order.id}><header><ShoppingBag size={18} /><strong>Ordine #{order.pickupNumber ?? order.code}</strong><span>{new Date(order.createdAt).toLocaleDateString('it-IT')}</span><b>{euro(order.totalCents)}</b></header><span className="account-status">{orderLabels[order.status]}</span><p>{order.lines.map(line => `${line.quantity}× ${line.name}`).join(' · ')}</p><div className="business-actions"><button className="secondary" onClick={() => onReorder(order)}><RefreshCw size={18} aria-hidden="true" />Riordina</button>{order.lines.slice(0, 3).map((line, i) => <button key={i} className="text-button" disabled={busy} onClick={() => void action('favorite', { line: { productId: line.productId, quantity: line.quantity, selections: line.selections, note: line.note }, title: line.name }, 'Configurazione salvata nei preferiti.')}><Heart size={15} />Salva {line.name}</button>)}</div></article>)}</div> : <div className="account-empty"><ShoppingBag size={30} /><h3>Nessun ordine</h3><p>Qui trovi gli ordini fatti con questo profilo.</p><button className="secondary" onClick={onBack}><Utensils size={18} aria-hidden="true" />Apri il menù</button></div>}</Section>}
      {section === 'rewards' && <div className="customer-rewards-layout"><Section title={config.loyalty.name}><div className="customer-points"><Star size={27} /><strong>{data.balance.available}</strong><span>punti in {settings.name}</span></div>{config.loyalty.enabled ? <><p>Ogni {euro(config.loyalty.centsPerPoint)} vale un punto. Con {config.loyalty.rewardPoints} punti ottieni {euro(config.loyalty.rewardCents)} in buono.</p><progress max={config.loyalty.rewardPoints} value={Math.min(data.balance.available, config.loyalty.rewardPoints)} aria-label="Progresso verso il premio" /><button className="primary" disabled={busy || data.balance.available < config.loyalty.rewardPoints} onClick={() => void action('redeem', {}, 'Buono creato. Lo trovi qui accanto.')}><Gift size={17} />Richiedi premio</button><small>Punti maturati dopo pagamento e ritiro. Rimborsi e scadenze sono considerati nel saldo.</small></> : <p>Questo locale non ha ancora attivato la raccolta punti.</p>}</Section><Section title="Il tuo portafoglio" description={`Buoni utilizzabili in ${settings.name}.`}>{data.rewards.length ? [...data.rewards].reverse().map(reward => <article className="customer-reward" key={reward.id}><Gift size={23} /><div><span className="account-kicker">{reward.source === 'referral' ? 'PREMIO INVITO · PIATTAFORMA' : 'FEDELTÀ DEL LOCALE'}</span><strong>{euro(reward.valueCents)} · {reward.name}</strong><small>{reward.revokedAt ? 'Non più disponibile' : reward.usedByKey ? 'Utilizzato' : new Date(reward.expiresAt).getTime() <= now ? 'Scaduto' : `Valido fino al ${new Date(reward.expiresAt).toLocaleDateString('it-IT')}`}</small><code>{reward.code}</code></div>{!reward.revokedAt && !reward.usedByKey && Date.parse(reward.expiresAt) > now && <button className="icon-button" aria-label="Copia codice premio" onClick={() => void copy(reward.code)}><Copy size={17} /></button>}</article>) : <div className="account-empty"><Gift size={30} /><h3>Nessun buono</h3><p>I tuoi premi compariranno qui.</p></div>}</Section></div>}
      {section === 'invites' && config.referrals.enabled && <CustomerInvites data={data} config={config.referrals} busy={busy} onAction={action} onCopy={copy} onRefresh={refresh} />}
    </>}
  </section>;
}
