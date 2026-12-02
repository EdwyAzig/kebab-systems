'use client';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, CalendarDays, Check, Plus, Search, Tag, Trash2 } from 'lucide-react';
import { catalogProducts, euro } from '../lib/catalog';
import type { Settings } from '../lib/catalog';
import { businessSettings } from '../lib/business-settings';
import type { Promotion } from '../lib/business-settings';
import { serviceDate } from '../lib/service-calendar';
import { MoneyInput, Notice, Section, SettingField, Toggle } from './business-ui';

const days = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'];
const dateLabel = (date: string) => new Date(date + 'T12:00:00').toLocaleDateString('it-IT', { day: 'numeric', month: 'short' });
export default function PromotionManager({ value, onChange }: { value: Settings; onChange: (value: Settings) => void }) {
  const config = businessSettings(value); const [editing, setEditing] = useState<string | null>(null);
  const [step, setStep] = useState(0); const [query, setQuery] = useState(''); const [productQuery, setProductQuery] = useState('');
  const editor = useRef<HTMLDivElement>(null);
  useEffect(() => { if (editing) editor.current?.scrollIntoView({ block: 'start' }); }, [step, editing]);
  const selected = config.promotions.find(p => p.id === editing);
  function update(next: Promotion) { onChange({ ...value, business: { ...config, promotions: config.promotions.map(p => p.id === next.id ? next : p) } }); }
  function add() {
    const id = crypto.randomUUID(); const promotion: Promotion = { id, name: 'Nuova promozione', code: 'SCONTO' + id.slice(0, 4).toUpperCase(), enabled: false, kind: 'percent', value: 10, minimumCents: 0, startsOn: '', endsOn: '', weekdays: [0, 1, 2, 3, 4, 5, 6], startTime: '00:00', endTime: '23:59', productIds: [], firstOrderOnly: false, maximumUses: 0 };
    onChange({ ...value, business: { ...config, promotions: [...config.promotions, promotion] } }); setEditing(id); setStep(0);
  }
  const today = serviceDate(new Date()).day;
  const status = (p: Promotion) => !p.enabled ? 'Disattivata' : p.endsOn && p.endsOn < today ? 'Terminata' : p.startsOn && p.startsOn > today ? 'Programmata' : 'Abilitata';
  const visible = config.promotions.filter(p => (p.name + ' ' + p.code).toLowerCase().includes(query.toLowerCase()));
  const availableProducts = catalogProducts(value).filter(p => value.products[p.id]?.enabled);
  return <div className="business-page">
    <div className="business-toolbar"><div><h2 className="toolbar-title">Le tue offerte <span className="business-tag">{config.promotions.length}</span></h2><p className="business-caption">Un codice, uno sconto. I premi fedeltà non si sommano alle offerte.</p></div><button className="primary" disabled={config.promotions.length >= 50} onClick={add}><Plus size={18} />Crea promozione</button></div>
    {!config.promotions.length ? <section className="promotion-empty"><span><Tag size={30} /></span><h2>Fai tornare la voglia di ordinare</h2><p>Un’offerta per la pausa pranzo, un benvenuto ai nuovi clienti o uno sconto sui tuoi prodotti.</p><div className="promotion-examples"><span>10% sul primo ordine</span><span>2 € da 15 € di spesa</span><span>Un’offerta nei giorni tranquilli</span></div><button className="secondary" onClick={add}>Crea la prima promozione <ArrowRight size={16} /></button></section> :
    <div className={'promotion-layout ' + (!selected ? 'no-editor' : '')}><div className="promotion-list">
      {config.promotions.length > 3 && <label className="business-search"><Search size={17} /><input aria-label="Cerca promozioni" placeholder="Nome o codice…" value={query} onChange={event => setQuery(event.target.value)} /></label>}
      {visible.map(p => <button key={p.id} className={'promotion-item ' + (editing === p.id ? 'selected' : '')} onClick={() => { setEditing(p.id); setStep(0); }} aria-pressed={editing === p.id}><Tag size={20} /><span><strong>{p.name}</strong><small>{p.code} · {p.kind === 'percent' ? p.value + '%' : euro(p.value)}</small><small>{p.startsOn ? 'Dal ' + dateLabel(p.startsOn) : 'Senza data di inizio'}{p.endsOn ? ' al ' + dateLabel(p.endsOn) : ''}</small></span><i className={'business-tag ' + (p.enabled && status(p) !== 'Terminata' ? 'enabled' : '')}>{status(p)}</i></button>)}
      {!visible.length && <p className="business-empty">Nessuna promozione trovata.</p>}
    </div>
    {selected && <div className="promotion-editor" ref={editor}>
      <Section title={selected.name} description="Configura l’offerta, controlla il riepilogo e poi salva tutto.">
        <nav className="promotion-steps" aria-label="Passaggi della promozione">{['Lo sconto', 'Quando', 'Condizioni'].map((label, index) => <button key={label} aria-current={step === index ? 'step' : undefined} onClick={() => setStep(index)}><b>{index + 1}</b>{label}</button>)}</nav>
        {step === 0 && <>
          <SettingField label="Nome dell’offerta"><input maxLength={80} value={selected.name} onChange={event => update({ ...selected, name: event.target.value })} /></SettingField>
          <SettingField label="Codice da inserire al checkout" help="Da 3 a 30 lettere, numeri o trattini."><input maxLength={30} value={selected.code} onChange={event => update({ ...selected, code: event.target.value.toUpperCase().replace(/\s/g, '') })} /></SettingField>
          <div className="business-fields"><SettingField label="Tipo di sconto"><select value={selected.kind} onChange={event => update({ ...selected, kind: event.target.value as Promotion['kind'], value: event.target.value === 'percent' ? 10 : 200 })}><option value="percent">Percentuale</option><option value="fixed">Importo in euro</option></select></SettingField><SettingField label={selected.kind === 'percent' ? 'Percentuale' : 'Importo dello sconto'}>{selected.kind === 'percent' ? <input type="number" min={1} max={100} value={selected.value} onChange={event => update({ ...selected, value: Number(event.target.value) })} /> : <MoneyInput value={selected.value} onChange={amount => update({ ...selected, value: amount })} />}</SettingField></div>
        </>}
        {step === 1 && <>
          <div className="business-fields"><SettingField label="Valida dal" help="Vuoto: nessuna data iniziale."><input type="date" value={selected.startsOn} onChange={event => update({ ...selected, startsOn: event.target.value })} /></SettingField><SettingField label="Valida fino al" help="Vuoto: nessuna scadenza."><input type="date" min={selected.startsOn} value={selected.endsOn} onChange={event => update({ ...selected, endsOn: event.target.value })} /></SettingField></div>
          <fieldset className="business-day-picker"><legend>Giorni validi</legend>{days.map((day, i) => <label key={day}><input type="checkbox" checked={selected.weekdays.includes(i)} onChange={() => update({ ...selected, weekdays: selected.weekdays.includes(i) ? selected.weekdays.filter(d => d !== i) : [...selected.weekdays, i] })} />{day}</label>)}</fieldset>
          {!selected.weekdays.length && <p className="error-text" role="alert">Scegli almeno un giorno.</p>}
          <div className="business-fields"><SettingField label="Dalle ore"><input type="time" value={selected.startTime} onChange={event => update({ ...selected, startTime: event.target.value })} /></SettingField><SettingField label="Alle ore"><input type="time" value={selected.endTime} onChange={event => update({ ...selected, endTime: event.target.value })} /></SettingField></div><p className="business-footnote">Gli orari seguono il fuso del locale: Italia.</p>
        </>}
        {step === 2 && <>
          <SettingField label="Spesa minima" help="Zero: nessuna spesa minima."><MoneyInput value={selected.minimumCents} onChange={minimumCents => update({ ...selected, minimumCents })} /></SettingField>
          <Toggle title="Solo il primo ordine nel locale" description="Richiede il profilo cliente; i precedenti ordini vengono verificati." checked={selected.firstOrderOnly} onChange={firstOrderOnly => update({ ...selected, firstOrderOnly })} />
          <details className="business-disclosure"><summary>Limita a prodotti specifici <span className="business-tag">{selected.productIds.length || 'Tutti'}</span></summary><p className="business-caption">Nessuna selezione: tutto il carrello. Altrimenti lo sconto riguarda solo i prodotti selezionati.</p><label className="business-search"><Search size={16} /><input aria-label="Cerca prodotti per la promozione" placeholder="Cerca un prodotto…" value={productQuery} onChange={event => setProductQuery(event.target.value)} /></label><div className="promotion-products">{availableProducts.filter(p => (value.products[p.id]?.name ?? p.name).toLowerCase().includes(productQuery.toLowerCase())).map(p => <label key={p.id}><input type="checkbox" checked={selected.productIds.includes(p.id)} onChange={() => update({ ...selected, productIds: selected.productIds.includes(p.id) ? selected.productIds.filter(id => id !== p.id) : [...selected.productIds, p.id] })} />{value.products[p.id]?.name ?? p.name}</label>)}</div>{selected.productIds.length > 0 && <button className="text-button" onClick={() => update({ ...selected, productIds: [] })}>Applica a tutti i prodotti</button>}</details>
          <details className="business-disclosure"><summary>Limite di utilizzi</summary><SettingField label="Numero massimo di utilizzi" help="Zero: senza limite."><input type="number" min={0} max={1000000} value={selected.maximumUses} onChange={event => update({ ...selected, maximumUses: Number(event.target.value) })} /></SettingField></details>
        </>}
        <div className="promotion-step-actions"><button className="text-button" disabled={step === 0} onClick={() => setStep(step - 1)}><ArrowLeft size={16} />Indietro</button>{step < 2 && <button className="secondary" onClick={() => setStep(step + 1)}>Continua <ArrowRight size={16} /></button>}</div>
      </Section>
      <section className="promotion-review"><span className="business-caption"><Check size={15} /> RIEPILOGO DELL’OFFERTA</span><h3>{selected.kind === 'percent' ? selected.value + '% di sconto' : euro(selected.value) + ' di sconto'}{selected.minimumCents > 0 ? ' da ' + euro(selected.minimumCents) + ' di spesa' : ''}</h3><p>Codice <b>{selected.code}</b> · {selected.productIds.length ? selected.productIds.length + (selected.productIds.length === 1 ? ' prodotto selezionato' : ' prodotti selezionati') : 'Su tutto il carrello'}{selected.firstOrderOnly ? ' · Solo primo ordine' : ''}</p><p><CalendarDays size={15} /> {selected.weekdays.length === 7 ? 'Tutti i giorni' : selected.weekdays.map(day => days[day]).join(', ')} · {selected.startTime}–{selected.endTime}</p><p>{selected.startsOn ? 'Dal ' + dateLabel(selected.startsOn) : 'Senza data di inizio'}{selected.endsOn ? ' al ' + dateLabel(selected.endsOn) : ' · Senza scadenza'}{selected.maximumUses > 0 ? ' · Fino a ' + selected.maximumUses + ' utilizzi' : ''}</p>
        <Toggle title="Abilita la promozione" description="Le modifiche diventano disponibili dopo Salva tutto." checked={selected.enabled} onChange={enabled => update({ ...selected, enabled })} />
        <p className="business-footnote">Date, prodotti e limiti vengono verificati dal server.</p>
      </section>
      <button className="text-button business-danger" onClick={() => { onChange({ ...value, business: { ...config, promotions: config.promotions.filter(p => p.id !== selected.id) } }); setEditing(null); }}><Trash2 size={16} />Rimuovi dalla bozza</button>
    </div>}
    </div>}
  </div>;
}
