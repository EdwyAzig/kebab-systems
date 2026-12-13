'use client';
import { useDemo } from './workspace-client';
import { paymentLabel } from '../lib/payment-display';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Bell, BellOff, ChefHat, ChevronDown, ClipboardList, Maximize2, Minimize2, Plus, RefreshCw, Search, X } from 'lucide-react';
import type { Settings } from '../lib/catalog';
import type { Order, OrderStatus } from '../lib/domain';
import { isScheduledHeld, kitchenAttention, kitchenPickupLabel, productionSummary, sortByKitchenPriority, structureLineChoices } from '../lib/kitchen';
import type { ProductionRow } from '../lib/kitchen';
import { formatOrderTime, kitchenStatusLabels } from '../lib/order-display';
import { businessSettings } from '../lib/business-settings';
import { serviceOpen } from '../lib/service-calendar';
import KitchenTicket from './kitchen-ticket';
import KitchenQueue from './kitchen-queue';
import Modal from './ui/modal';

type KitchenTab = 'board' | 'scheduled' | 'history';
type QueueFilter = 'all' | 'received' | 'preparing' | 'ready' | 'attention';
type Props = {
  orders: Order[]; settings: Settings; savingIds: Set<string>; ticketErrors: Record<string, string>; sound: boolean; lastSync: string; connected: boolean; fullscreen: boolean;
  onToggleFullscreen: () => void; onToggleSound: () => void; onTestSound: () => void; onAcknowledge: (order: Order) => void; onRefresh: () => void; onCounterOrder: () => void;
  onStatus: (order: Order, status: OrderStatus) => void; onPay: (order: Order) => void; onVerifyAge: (order: Order) => void;
  onBumpPickup: (order: Order, minutes: number) => void; onToggleLine: (order: Order, index: number) => void;
  onPacking: (order: Order, checked: number[], accessories: boolean) => void; onReject: (order: Order) => void;
  onPrepareBatch: (members: ProductionRow['members']) => void;
};
export default function KitchenBoard({ orders, settings, savingIds, ticketErrors, sound, lastSync, connected, fullscreen, onToggleFullscreen, onToggleSound, onTestSound, onAcknowledge, onRefresh, onCounterOrder, onStatus, onPay, onVerifyAge, onBumpPickup, onToggleLine, onPacking, onReject, onPrepareBatch }: Props) {
  const demo = useDemo();
  const [tab, setTab] = useState<KitchenTab>('board');
  const [now, setNow] = useState(() => Date.now());
  const [query, setQuery] = useState(''); const [searchOpen, setSearchOpen] = useState(false); const searchField = useRef<HTMLInputElement>(null); const [queueFilter, setQueueFilter] = useState<QueueFilter>('all');
  const [sort, setSort] = useState<'pickup' | 'received'>('pickup');
  const [mode, setMode] = useState<'orders' | 'quantities'>('orders');
  const [opened, setOpened] = useState<string | null>(null);
  const controls = useRef<HTMLDivElement>(null); const firstView = useRef(true);
  useEffect(() => { if (searchOpen) searchField.current?.focus(); }, [searchOpen]);
  const knownIds = useRef<Set<string> | null>(null);
  const attentionIcon = useRef<SVGSVGElement>(null);
  const config = businessSettings(settings); const batchEnabled = config.kitchen.batchPreparationEnabled;
  const quantities = mode === 'quantities' && batchEnabled && tab === 'board';
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 15000); return () => clearInterval(timer); }, []);
  useEffect(() => {
    const previousIds = knownIds.current;
    knownIds.current = connected ? new Set(orders.map(order => order.id)) : null;
    const icon = attentionIcon.current;
    if (!connected || !previousIds || !icon) return;
    if (!orders.some(order => order.status === 'received' && !order.acknowledgedAt && !previousIds.has(order.id))) return;

    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (preference.matches) return;
    const cue = icon.animate(
      [{ opacity: .55, transform: 'scale(.94)' }, { opacity: 1, transform: 'none' }],
      { duration: 140, easing: getComputedStyle(icon).getPropertyValue('--ease').trim() || 'ease-out' },
    );
    const cancelCue = () => cue.cancel();
    preference.addEventListener('change', cancelCue, { once: true });
    return () => {
      cancelCue();
      preference.removeEventListener('change', cancelCue);
    };
  }, [connected, orders]);
  useEffect(() => {
    if (!fullscreen) return;
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape' && !document.querySelector('dialog[open]')) onToggleFullscreen(); };
    window.addEventListener('keydown', escape); return () => window.removeEventListener('keydown', escape);
  }, [fullscreen, onToggleFullscreen]);

  const unacknowledged = orders.filter(order => order.status === 'received' && !order.acknowledgedAt);
  const scheduled = orders.filter(order => isScheduledHeld(order, settings.preparationMinutes, now));
  const active = orders.filter(order => ['received', 'preparing', 'ready'].includes(order.status) && (!isScheduledHeld(order, settings.preparationMinutes, now) || !order.acknowledgedAt));
  const attention = active.filter(order => kitchenAttention(order, settings.preparationMinutes, now));
  const history = orders.filter(order => ['collected', 'rejected'].includes(order.status));
  const counts = { received: active.filter(order => order.status === 'received').length, preparing: active.filter(order => order.status === 'preparing').length, ready: active.filter(order => order.status === 'ready').length };
  const visible = useMemo(() => {
    let list = tab === 'scheduled' ? scheduled : tab === 'history' ? history : active;
    const q = query.trim().toLocaleLowerCase('it');
    if (q) list = list.filter(order => [order.code, String(order.pickupNumber ?? ''), order.customerName, order.customerNote ?? '', ...order.lines.flatMap(line => [line.name, ...line.choices, ...line.omitted, line.note])].join(' ').toLocaleLowerCase('it').includes(q));
    if (tab === 'board' && !quantities && queueFilter !== 'all') list = list.filter(order => queueFilter === 'attention' ? kitchenAttention(order, settings.preparationMinutes, now) : order.status === queueFilter);
    if (tab === 'history') return [...list].sort((a,b) => b.createdAt.localeCompare(a.createdAt));
    return sort === 'received' ? [...list].sort((a,b) => a.createdAt.localeCompare(b.createdAt)) : sortByKitchenPriority(list, now);
  }, [orders, query, tab, queueFilter, quantities, sort, now, settings.preparationMinutes]);
  useEffect(() => { if (firstView.current) { firstView.current = false; return; } controls.current?.scrollIntoView({ block: 'start' }); }, [tab, queueFilter, mode, sort]);
  const production = productionSummary(visible);
  const current = orders.find(order => order.id === opened);
  const open = settings.acceptingOrders && (!config.schedule.enabled || serviceOpen(settings));
  function focusAttention() { setTab('board'); setMode('orders'); setQueueFilter('attention'); setQuery(''); }
  function ticketProps(order: Order) {
    return { order, saveError: ticketErrors[order.id], busy: savingIds.has(order.id) || !connected, compact: fullscreen, packingEnabled: config.packing.enabled, accessoriesRequired: config.packing.checkAccessories,
      onPacking: (checked: number[], accessories: boolean) => onPacking(order, checked, accessories),
      scheduled: isScheduledHeld(order, settings.preparationMinutes, now), onAcknowledge: () => onAcknowledge(order),
      onAccept: () => onStatus(order, 'preparing'), onReject: () => { setOpened(null); onReject(order); },
      onReady: () => onStatus(order, 'ready'), onCollect: () => onStatus(order, 'collected'), onPay: () => onPay(order),
      onVerifyAge: () => onVerifyAge(order),
      onUndo: () => onStatus(order, order.status === 'ready' ? 'preparing' : 'received'),
      onBumpPickup: (minutes: number) => onBumpPickup(order, minutes), onToggleLine: (index: number) => onToggleLine(order, index) };
  }
  return <div className={'kds-shell order-workspace' + (fullscreen ? ' is-fullscreen' : '')}>
    <header className="kds-top"><div className="kds-top-copy"><h1>Ordini<span>.</span></h1><p className={'kds-connection ' + (connected ? 'online' : 'offline')}><i />{connected ? open ? 'Connesso · Ordini aperti' : 'Connesso · Servizio chiuso o in pausa' : lastSync ? 'Connessione interrotta · dati non aggiornati' : 'In attesa di sincronizzazione'}</p></div><div className="kds-top-actions">
      <button className="secondary" onClick={onToggleSound} aria-label={sound ? 'Disattiva suono nuovi ordini' : 'Attiva suono nuovi ordini'} aria-pressed={sound}>{sound ? <Bell size={18} /> : <BellOff size={18} />}<span>{sound ? 'Suono attivo' : 'Suono spento'}</span></button>
      <button className="secondary kitchen-test-sound" onClick={onTestSound}>Testa il suono</button>
      <button className="secondary" onClick={onToggleFullscreen} aria-label={fullscreen ? 'Esci da schermo intero' : 'Schermo intero'}>{fullscreen ? <Minimize2 size={18} /> : <Maximize2 size={18} />}<span>{fullscreen ? 'Esci' : 'Schermo intero'}</span></button>
      <button className="secondary order-search-toggle" aria-label={searchOpen ? 'Chiudi ricerca ordini' : 'Mostra ricerca ordini'} aria-expanded={searchOpen} onClick={() => { setSearchOpen(!searchOpen); if (searchOpen) setQuery(''); }}><Search size={18} /></button><button className="secondary kds-counter-order" disabled={!connected} onClick={onCounterOrder}><Plus size={18} />Ordine al banco</button>
    </div></header>
    {(attention.length > 0 || unacknowledged.length > 0) && <section className="kitchen-attention" aria-label="Richiami ordini">
      <AlertCircle ref={attentionIcon} size={20} aria-hidden="true" />
      <div>
        <strong>{attention.length ? attention.length + (attention.length === 1 ? ' ordine da controllare' : ' ordini da controllare') : unacknowledged.length + ' da confermare'}</strong>
        {unacknowledged.length > 0 && <small className="kitchen-new-arrivals" role="status">{unacknowledged.length} da confermare</small>}
        <p>{attention.length ? 'Ci sono comande in attesa o oltre il tempo previsto.' : 'La coda è aggiornata. Il lavoro aperto resta al suo posto.'}</p>
      </div>
      <button onClick={attention.length ? focusAttention : () => { setTab('board'); setMode('orders'); setQueueFilter('received'); setQuery(''); }}>Vedi ordini</button>
    </section>}
    <div className="order-controls-anchor" ref={controls} aria-hidden="true" /><div className="order-controls">
      <nav className="order-periods" aria-label="Sezioni ordini">{([['board','In corso',active.length],['scheduled','Programmati',scheduled.length],['history','Storico',history.length]] as const).map(([id,label,count]) => <button key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => { setTab(id); setQueueFilter('all'); }}>{label}<b>{count}</b></button>)}</nav>
      <div className={'order-search-row' + (searchOpen || query ? ' is-open' : '')}><label className="kds-search"><Search size={18} /><input ref={searchField} value={query} onChange={event => setQuery(event.target.value)} placeholder="Numero, nome o prodotto…" aria-label="Cerca ordini" />{query && <button aria-label="Cancella ricerca ordini" onClick={() => setQuery('')}><X size={17} /></button>}</label><button className="order-refresh" aria-label="Aggiorna ordini" onClick={onRefresh}><RefreshCw size={18} /></button></div>
      {tab === 'board' && !quantities && <nav className="queue-filters" aria-label="Stato degli ordini">{([['all','Tutti',active.length],['received','Nuovi',counts.received],['preparing','In preparazione',counts.preparing],['ready','Pronti',counts.ready]] as const).map(([id,label,count]) => <button key={id} data-filter={id} aria-pressed={queueFilter === id} onClick={() => { setQueueFilter(queueFilter === id ? 'all' : id); setMode('orders'); }}>{label}<b>{count}</b></button>)}{queueFilter === 'attention' && <button aria-pressed="true" onClick={() => setQueueFilter('all')}>Da controllare <X size={14} /></button>}</nav>}
    </div>
    <div className="order-view-options">{tab === 'board' && batchEnabled ? <nav className="order-modes" aria-label="Vista di preparazione"><button aria-pressed={!quantities} onClick={() => setMode('orders')}><ClipboardList size={16} />Per ordine</button><button aria-pressed={quantities} onClick={() => setMode('quantities')}><ChefHat size={16} />Per quantità</button></nav> : <span className="order-result-count">{visible.length} {visible.length === 1 ? 'ordine' : 'ordini'}</span>}<label className="order-sort"><span>Ordina</span><select aria-label="Ordinamento ordini" value={sort} onChange={event => setSort(event.target.value as typeof sort)}><option value="pickup">Prima da ritirare</option><option value="received">Prima ricevuti</option></select><ChevronDown size={15} /></label></div>
    {quantities ? <section className="batch-workspace"><div className="batch-explainer"><strong>Ricette uguali, preparate insieme</strong><p>Solo righe ancora da preparare di ordini accettati. Ogni comanda mantiene il proprio confezionamento.</p>{counts.received > 0 && <button className="text-button" onClick={() => { setMode('orders'); setQueueFilter('received'); }}>{counts.received} nuovi ordini da accettare</button>}</div>{production.map(row => <article className="batch-row" key={row.key}><header><strong>{row.quantity}×</strong><div><h2>{row.name}</h2><p>Primo ritiro {formatOrderTime(row.pickup)}</p></div></header><ul className="kds-line-meta">{structureLineChoices(row.line).map((choice,i) => <li key={i} className={'kds-choice-' + choice.kind}>{choice.label}{choice.value ? ': ' + choice.value : ''}</li>)}</ul>{row.note && <p className="queue-warning note">{row.note}</p>}<div className="batch-destinations">{[...new Set(row.members.map(member => member.orderId))].map(id => { const order = orders.find(item => item.id === id); return order && <button key={id} onClick={() => setOpened(id)}>{kitchenPickupLabel(order)}</button>; })}</div><button className="primary" disabled={row.members.some(member => savingIds.has(member.orderId)) || !connected} onClick={() => onPrepareBatch(row.members)}>Segna {row.quantity} {row.quantity === 1 ? 'preparato' : 'preparati'}</button></article>)}{!production.length && <div className="kds-empty-panel"><h2>Nessuna preparazione da riunire</h2><p>Accetta le nuove comande oppure controlla gli ordini già preparati.</p><button className="secondary" onClick={() => { setMode('orders'); setQueueFilter('all'); }}>Torna agli ordini</button></div>}</section> : <>
      <div className="kitchen-mobile-list"><KitchenQueue orders={visible} now={now} preparationMinutes={settings.preparationMinutes} savingIds={savingIds} ticketErrors={ticketErrors} connected={connected} onOpen={order => setOpened(order.id)} onAccept={order => isScheduledHeld(order, settings.preparationMinutes, now) ? onAcknowledge(order) : onStatus(order,'preparing')} /></div>
      <div className="kitchen-desktop-board">{tab === 'board' ? <div className="kds-board">{([['received','Nuovi','new'],['preparing','Preparazione','prep'],['ready','Pronti','ready']] as const).map(([status,label,tone]) => <section key={status} className={'kds-column tone-' + tone}><header><h2>{label}</h2><b>{visible.filter(order => order.status === status).length}</b></header><div className="kds-column-body">{visible.filter(order => order.status === status).map(order => <KitchenTicket key={order.id} {...ticketProps(order)} />)}</div></section>)}</div> : <div className="kds-list-grid">{visible.map(order => <KitchenTicket key={order.id} {...ticketProps(order)} />)}</div>}</div>
      {!visible.length && <div className="kds-empty-panel"><h2>{query ? 'Nessun ordine trovato' : tab === 'scheduled' ? 'Nessun ordine programmato' : tab === 'history' ? 'Nessun ordine nello storico' : 'Nessun ordine in questa vista'}</h2><p>{query || queueFilter !== 'all' ? 'Cambia ricerca o torna alla coda completa.' : 'Le nuove comande compariranno qui.'}</p>{(query || queueFilter !== 'all') && <button className="secondary" onClick={() => { setQuery(''); setQueueFilter('all'); }}>Mostra tutti</button>}</div>}
    </>}
    <footer className="kds-footer"><span>{connected ? 'Aggiornamento automatico' : 'Ultimi dati ricevuti: controlla la connessione'}</span><span>{lastSync ? formatOrderTime(lastSync) : 'Sincronizzazione…'}{demo ? ' · Demo' : ''}</span></footer>
    <p className="kitchen-notification-note">Richiami e suono funzionano con questa schermata aperta. Non sono notifiche push a telefono bloccato.</p>
    {opened && <Modal title={'Ordine ' + (current ? kitchenPickupLabel(current) : '')} onClose={() => setOpened(null)} icon={ClipboardList} className="kitchen-order-dialog">{current ? <><div className="order-dialog-context"><span>{current.customerName}</span><span>Ritiro {formatOrderTime(current.pickup)}</span></div><p className={'order-dialog-status status-' + current.status}>{kitchenStatusLabels[current.status]}</p>{kitchenAttention(current, settings.preparationMinutes, now) && <p className="queue-reminder"><AlertCircle size={16} />{kitchenAttention(current, settings.preparationMinutes, now)}</p>}<KitchenTicket {...ticketProps(current)} /><p className="order-dialog-hint">Chiudi per tornare allo stesso punto della coda.</p></> : <p>Questo ordine non è più tra quelli caricati. Aggiorna la coda.</p>}</Modal>}
  </div>;
}
