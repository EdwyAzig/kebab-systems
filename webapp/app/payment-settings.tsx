'use client';

import { apiUrl } from './api-url';
import { useState } from 'react';
import PaymentConnections from './payment-connections';
import { useDemo } from './workspace-client';
import { ArrowRight, ExternalLink, Search, X } from 'lucide-react';
import research from '../data/payment-research.json';
import type { Settings } from '../lib/catalog';
import { businessSettings } from '../lib/business-settings';
import { MoneyInput, Notice, Section, SettingField, Toggle } from './business-ui';
import Modal from './ui/modal';


function PaymentLogo({ src, name, className = 'payment-logo' }: { src: string; name: string; className?: string }) {
  return <img className={className} src={src} alt={name} width={120} height={40} loading="lazy" decoding="async" />;
}

export default function PaymentSettings({ value, onChange }: { value: Settings; onChange: (value: Settings) => void }) {
  const demo = useDemo();
  const config = businessSettings(value);
  const payments = config.payments;
  const [tab, setTab] = useState<'rules' | 'providers' | 'methods'>('rules');
  const [query, setQuery] = useState('');
  const [onlySelected, setOnlySelected] = useState(false);
  const [methodQuery, setMethodQuery] = useState('');
  const [comparison, setComparison] = useState<string[]>([]);
  const [showComparison, setShowComparison] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);

  function change(next: typeof payments) {
    onChange({ ...value, business: { ...config, payments: next } });
  }

  function toggleSelection(id: string, field: 'providers' | 'methods') {
    change({
      ...payments,
      [field]: payments[field].includes(id) ? payments[field].filter(item => item !== id) : [...payments[field], id],
    });
  }

  const providerIds = new Set(payments.providers);

  const filtered = research.providers
    .filter(provider => (!onlySelected || providerIds.has(provider.id))
      && [provider.name, provider.bestFor, provider.convenienceHint, ...provider.differences, provider.pricingSummary, ...provider.methods.map(id => research.methods.find(method => method.id === id)?.name ?? id)].join(' ').toLowerCase().includes(query.toLowerCase()))
    .slice()
    .sort((a, b) => a.displayRank - b.displayRank);
  const compared = research.providers.filter(provider => comparison.includes(provider.id)).sort((a, b) => a.displayRank - b.displayRank);
  const methods = research.methods
    .filter(method => (method.name + ' ' + method.description).toLowerCase().includes(methodQuery.toLowerCase()))
    .slice()
    .sort((a, b) => a.displayRank - b.displayRank);

  return <div className="business-page payments-page">
    <nav className="business-tabs" aria-label="Configurazione pagamenti">
      {([['rules', 'Al ritiro'], ['providers', 'Servizi online'], ['methods', 'Carte e wallet']] as const).map(([id, label]) => (
        <button key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>{label}</button>
      ))}
    </nav>

    {tab === 'rules' && <div className="program-layout">
      <Section title="Pagamento al ritiro" description={demo ? "Opzioni per gli ordini di prova." : "Contanti o POS del locale."}>
        <Toggle title="Consenti il pagamento al ritiro" checked={payments.payAtPickup} onChange={payAtPickup => change({ ...payments, payAtPickup })} />
        {payments.payAtPickup && <>
          <Toggle title="Contanti al banco" checked={payments.cashAtPickup} onChange={cashAtPickup => change({ ...payments, cashAtPickup })} />
          <Toggle title="Carta sul POS del locale" description="Il personale registra il pagamento. Il POS fisico non è collegato." checked={payments.cardAtPickup} onChange={cardAtPickup => change({ ...payments, cardAtPickup })} />
          {!payments.cashAtPickup && !payments.cardAtPickup && <Notice>Nessuna opzione al banco selezionata: i clienti non potranno confermare l’ordine.</Notice>}
        </>}
        <details className="business-disclosure">
          <summary>Limiti di importo</summary>
          <div className="business-fields">
            <SettingField label="Spesa minima per ordine" help="Zero: nessun minimo.">
              <MoneyInput value={payments.minimumOrderCents} onChange={minimumOrderCents => change({ ...payments, minimumOrderCents })} />
            </SettingField>
            <SettingField label="Massimo da pagare al ritiro" help="Zero: nessun limite.">
              <MoneyInput value={payments.maximumPickupCents} onChange={maximumPickupCents => change({ ...payments, maximumPickupCents })} />
            </SettingField>
          </div>
        </details>
        {!payments.payAtPickup && <Notice>Per ricevere ordini serve almeno un servizio online collegato e abilitato.</Notice>}
      </Section>

<aside className="online-payment-summary"><h2>Come vuoi incassare?</h2><p>Al ritiro, online o entrambi.</p><button className="secondary" onClick={() => setTab('providers')}>Collega un servizio <ArrowRight size={16}/></button><small>Il conto e gli incassi appartengono al locale.</small></aside>
    </div>}

    {tab === 'providers' && <>
      <PaymentConnections selected={payments.providers} onSelect={providers => change({ ...payments, providers })}/>
      <details className="business-disclosure"><summary>Confronta tutti i servizi</summary>
      <div className="payment-catalog-heading">
        <div>
          <h2>Trova il servizio adatto al tuo locale</h2>
          <p>Ordinati dai più convenienti per un locale in Italia (listini pubblicati; il contratto del conto conta). Puoi salvare più preferenze.</p>
        </div>
        <span className="business-tag">{payments.providers.length} preferenze</span>
      </div>
      <div className="business-toolbar">
        <label className="business-search">
          <Search size={18} />
          <input value={query} onChange={event => setQuery(event.target.value)} placeholder="Es. Satispay, senza canone, Stripe…" aria-label="Cerca fornitori di pagamento" />
        </label>
        <label className="payment-filter">
          <input type="checkbox" checked={onlySelected} onChange={event => setOnlySelected(event.target.checked)} />
          Solo scelti
        </label>
      </div>
      <p className="business-caption">{filtered.length} servizi · fonti verificate il 1 dicembre 2026</p>
      <div className="payment-provider-list">
        {filtered.map(provider => {
          const selected = providerIds.has(provider.id);

          return <article className={'payment-provider compact-provider ' + (selected ? 'selected' : '')} key={provider.id}>
            <header>
              <PaymentLogo src={provider.logo} name={provider.name} />
              <div>
                <h2>{provider.name}</h2>
                <span className="business-caption">{provider.bestFor}</span>
                {provider.platformRecommended && <span className="payment-badge">Consigliato per più locali</span>}
              </div>
              <label className="payment-select">
                <input aria-label={'Scegli ' + provider.name} type="checkbox" checked={selected} onChange={() => toggleSelection(provider.id, 'providers')} />
                <span>{selected ? 'Scelto' : 'Scegli'}</span>
              </label>
            </header>
            <p className="payment-convenience">{provider.convenienceHint}</p>
            <p className="payment-price">{provider.pricingSummary}</p>
            <div className="payment-provider-actions">
              <button className="text-button" onClick={() => setExpanded(expanded === provider.id ? null : provider.id)} aria-expanded={expanded === provider.id}>
                {expanded === provider.id ? 'Chiudi dettagli' : 'Metodi, differenze e requisiti'}
              </button>
              <label>
                <input
                  aria-label={'Confronta ' + provider.name}
                  type="checkbox"
                  checked={comparison.includes(provider.id)}
                  disabled={!comparison.includes(provider.id) && comparison.length >= 3}
                  onChange={() => setComparison(comparison.includes(provider.id) ? comparison.filter(id => id !== provider.id) : [...comparison, provider.id])}
                />
                Confronta
              </label>
            </div>
            {expanded === provider.id && <div className="payment-provider-details">
              <div className="payment-method-chips">
                {provider.methods.map(id => {
                  const method = research.methods.find(item => item.id === id);
                  return method
                    ? <span key={id} className="payment-method-chip"><PaymentLogo src={method.logo} name={method.name} className="payment-logo payment-logo-xs" />{method.name}</span>
                    : <span key={id}>{id}</span>;
                })}
              </div>
              <h3>Cosa cambia</h3>
              <ul>{provider.differences.map(item => <li key={item}>{item}</li>)}</ul>
              <h3>Canoni e costi fissi</h3>
              <p>{provider.fixedCosts}</p>
              <h3>Per attivarlo</h3>
              <ul>{provider.activationRequirements.map(item => <li key={item}>{item}</li>)}</ul>
              <h3>Da considerare</h3>
              <ul>{provider.limitations.map(item => <li key={item}>{item}</li>)}</ul>
              <div className="payment-sources">
                {provider.sources.map(source => <a key={source.url} href={source.url} target="_blank" rel="noreferrer">{source.title}<ExternalLink size={13} /></a>)}
              </div>
            </div>}
          </article>;
        })}
      </div>
      {filtered.length === 0 && <div className="business-empty">
        <Search size={28} />
        <h3>Nessun servizio trovato</h3>
        <p>Prova un altro nome o rimuovi il filtro “Solo scelti”.</p>
        <button className="secondary" onClick={() => { setQuery(''); setOnlySelected(false); }}>Mostra tutti i servizi</button>
      </div>}
      {comparison.length > 0 && <div className="payment-compare-tray">
        <span>
          <strong>{comparison.length}/3 nel confronto</strong>
          <small>{compared.map(provider => provider.name).join(' · ')}</small>
        </span>
        <button className="text-button" aria-label="Svuota confronto" onClick={() => setComparison([])}><X size={18} /></button>
        <button className="primary" onClick={() => setShowComparison(true)}>Confronta servizi</button>
      </div>}
      </details>
    </>}

    {tab === 'methods' && <>
      <Notice>Carte e wallet sono ciò che il cliente usa. I servizi online li elaborano. Qui salvi le preferenze: i metodi online non sono ancora disponibili al checkout finché il servizio non è collegato e collaudato.</Notice>
      <label className="business-search">
        <Search size={18} />
        <input aria-label="Cerca carte e wallet" placeholder="Cerca carte, Apple Pay, Satispay…" value={methodQuery} onChange={event => setMethodQuery(event.target.value)} />
      </label>
      <div className="payment-method-grid">
        {methods.map(method => {
          const compatible = method.providerIds.filter(id => providerIds.has(id));
          const selected = payments.methods.includes(method.id);
          return <article key={method.id} className={selected ? 'selected' : ''}>
            <header>
              <PaymentLogo src={method.logo} name={method.name} className="payment-logo payment-logo-md" />
              <h3>{method.name}</h3>
              <input aria-label={'Vorrei accettare ' + method.name} type="checkbox" checked={selected} onChange={() => toggleSelection(method.id, 'methods')} />
            </header>
            <p>{method.description}</p>
            <small>
              {compatible.length
                ? 'Servizi scelti compatibili: ' + compatible.map(id => research.providers.find(provider => provider.id === id)?.name).join(', ')
                : method.providerIds.length
                  ? 'Da valutare con un servizio compatibile.'
                  : 'Gestione al ritiro, senza pagamento online.'}
            </small>
            <details>
              <summary>Requisiti e differenze</summary>
              <ul>{[...method.requirements, ...method.limitations].map((item, index) => <li key={index}>{item}</li>)}</ul>
              {method.sources.slice(0, 2).map(source => <a key={source.url} href={source.url} target="_blank" rel="noreferrer">Fonte ufficiale <ExternalLink size={12} /></a>)}
            </details>
          </article>;
        })}
      </div>
      {!methods.length && <p className="business-empty">Nessun metodo corrisponde alla ricerca.</p>}
    </>}

    <p className="business-footnote">Preferenze e importi dimostrativi. Prezzi dei listini soggetti alle condizioni delle fonti. La selezione non apre conti e non attiva addebiti.</p>

    {showComparison && <Modal title="Confronto dei servizi" wide onClose={() => setShowComparison(false)}>
      <p>Confronta il costo complessivo: metodo, carta, paese e contratto possono cambiarlo.</p>
      <div className="payment-comparison">
        {compared.map(provider => (
          <article key={provider.id}>
            <PaymentLogo src={provider.logo} name={provider.name} className="payment-logo payment-logo-md" />
            <h3>{provider.name}</h3>
            <dl>
              <dt>Convenienza</dt><dd>{provider.convenienceHint}</dd>
              <dt>Adatto a</dt><dd>{provider.bestFor}</dd>
              <dt>Costi pubblicati</dt><dd>{provider.pricingSummary}</dd>
              <dt>Canoni e costi fissi</dt><dd>{provider.fixedCosts}</dd>
              <dt>Cosa cambia</dt><dd>{provider.differences.join(' ')}</dd>
              <dt>Attivazione</dt><dd>{provider.activationRequirements.join(' · ')}</dd>
            </dl>
            <div className="payment-sources">
              {provider.sources.map(source => <a key={source.url} href={source.url} target="_blank" rel="noreferrer">{source.title}<ExternalLink size={12} /></a>)}
            </div>
          </article>
        ))}
      </div>
    </Modal>}
  </div>;
}
