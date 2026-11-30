'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  BellOff,
  ChefHat,
  Maximize2,
  Minimize2,
  Plus,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import type { Settings } from '../lib/catalog';
import type { Order, OrderStatus } from '../lib/domain';
import {
  isKitchenLate,
  isScheduledHeld,
  productionSummary,
  sortByKitchenPriority,
} from '../lib/kitchen';
import { formatOrderTime, kitchenStatusLabels } from '../lib/order-display';
import KitchenTicket from './kitchen-ticket';

type KitchenTab = 'board' | 'scheduled' | 'history';

export default function KitchenBoard({
  orders,
  settings,
  busy,
  sound,
  lastSync,
  connected,
  fullscreen,
  onToggleFullscreen,
  onToggleSound,
  onRefresh,
  onCounterOrder,
  onStatus,
  onPay,
  onBumpPickup,
  onToggleLine,
  onReject,
}: {
  orders: Order[];
  settings: Settings;
  busy: boolean;
  sound: boolean;
  lastSync: string;
  connected: boolean;
  fullscreen: boolean;
  onToggleFullscreen: () => void;
  onToggleSound: () => void;
  onRefresh: () => void;
  onCounterOrder: () => void;
  onStatus: (order: Order, status: OrderStatus) => void;
  onPay: (order: Order) => void;
  onBumpPickup: (order: Order, minutes: number) => void;
  onToggleLine: (order: Order, index: number) => void;
  onReject: (order: Order) => void;
}) {
  const [tab, setTab] = useState<KitchenTab>('board');
  const [now, setNow] = useState(() => Date.now());
  const [query, setQuery] = useState('');
  const [productionOpen, setProductionOpen] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!fullscreen) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onToggleFullscreen();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fullscreen, onToggleFullscreen]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter((order) => {
      const hay = [
        order.customerName,
        order.code,
        String(order.pickupNumber ?? ''),
        ...order.lines.map((line) => line.name),
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [orders, query]);

  const scheduled = useMemo(
    () =>
      sortByKitchenPriority(
        filtered.filter((order) => isScheduledHeld(order, settings.preparationMinutes, now)),
        now,
      ),
    [filtered, settings.preparationMinutes, now],
  );

  const incoming = useMemo(
    () =>
      sortByKitchenPriority(
        filtered.filter((order) => order.status === 'received' && !isScheduledHeld(order, settings.preparationMinutes, now)),
        now,
      ),
    [filtered, settings.preparationMinutes, now],
  );

  const preparing = useMemo(
    () => sortByKitchenPriority(filtered.filter((order) => order.status === 'preparing'), now),
    [filtered, now],
  );

  const ready = useMemo(
    () => sortByKitchenPriority(filtered.filter((order) => order.status === 'ready'), now),
    [filtered, now],
  );

  const history = useMemo(
    () =>
      filtered
        .filter((order) => order.status === 'collected' || order.status === 'rejected')
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [filtered],
  );

  const lateCount = filtered.filter((order) => isKitchenLate(order, now)).length;
  const production = productionSummary([...incoming, ...preparing]);
  const productionTotal = production.reduce((sum, row) => sum + row.quantity, 0);

  function ticketProps(order: Order) {
    return {
      order,
      busy,
      compact: fullscreen,
      onAccept: () => onStatus(order, 'preparing'),
      onReject: () => onReject(order),
      onReady: () => onStatus(order, 'ready'),
      onCollect: () => onStatus(order, 'collected'),
      onPay: () => onPay(order),
      onUndo: () => {
        if (order.status === 'preparing') onStatus(order, 'received');
        else if (order.status === 'ready') onStatus(order, 'preparing');
      },
      onBumpPickup: (minutes: number) => onBumpPickup(order, minutes),
      onToggleLine: (index: number) => onToggleLine(order, index),
    };
  }

  return (
    <div className={`kds-shell${fullscreen ? ' is-fullscreen' : ''}`}>
      <header className="kds-top">
        <div className="kds-top-copy">
          <h1>
            La cucina<span>.</span>
          </h1>
          <p className={`kds-connection${connected ? ' online' : ' offline'}`}>
            <i />
            {connected
              ? settings.acceptingOrders
                ? 'Connesso · Ordini aperti'
                : 'Connesso · Ordini in pausa'
              : 'Connessione interrotta'}
          </p>
        </div>
        <div className="kds-top-actions">
          <button type="button" className="secondary" onClick={onToggleSound} aria-pressed={sound}>
            {sound ? <Bell size={17} /> : <BellOff size={17} />}
            {sound ? 'Suono' : 'Mutato'}
          </button>
          <button type="button" className="secondary" onClick={onToggleFullscreen}>
            {fullscreen ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
            {fullscreen ? 'Esci' : 'Schermo intero'}
          </button>
          <button type="button" className="primary" onClick={onCounterOrder}>
            <Plus size={17} /> Ordine al banco
          </button>
        </div>
      </header>

      <div className="kds-counters" aria-label="Riepilogo operativo">
        <div className="kds-counter tone-new">
          <span>Da accettare</span>
          <strong>{incoming.length}</strong>
        </div>
        <div className="kds-counter tone-prep">
          <span>In preparazione</span>
          <strong>{preparing.length}</strong>
        </div>
        <div className="kds-counter tone-ready">
          <span>Pronti</span>
          <strong>{ready.length}</strong>
        </div>
        <div className={`kds-counter tone-late${lateCount ? ' active' : ''}`}>
          <span>In ritardo</span>
          <strong>{lateCount}</strong>
        </div>
      </div>

      <div className="kds-toolbar">
        <div className="kds-tabs" role="tablist" aria-label="Sezioni cucina">
          {(
            [
              ['board', 'Board operativa'],
              ['scheduled', `Programmati${scheduled.length ? ` (${scheduled.length})` : ''}`],
              ['history', 'Storico'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              className={tab === id ? 'active' : ''}
              onClick={() => setTab(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="kds-toolbar-tools">
          <label className="kds-search">
            <Search size={16} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cerca nome o numero…"
              aria-label="Cerca ordini in cucina"
            />
          </label>
          <button type="button" className="secondary" onClick={() => setProductionOpen(true)}>
            <ChefHat size={16} /> Da preparare
          </button>
          <button type="button" className="text-button" onClick={onRefresh}>
            <RefreshCw size={15} />
            {lastSync ? formatOrderTime(lastSync) : 'Aggiorna'}
          </button>
        </div>
      </div>

      {tab === 'board' && (
        <div className="kds-board">
          <section className="kds-column tone-new">
            <header>
              <h2>Nuovi</h2>
              <b>{incoming.length}</b>
            </header>
            <div className="kds-column-body">
              {incoming.map((order) => (
                <KitchenTicket key={order.id} {...ticketProps(order)} />
              ))}
              {incoming.length === 0 && <p className="kds-column-empty">Nessun nuovo ordine</p>}
            </div>
          </section>
          <section className="kds-column tone-prep">
            <header>
              <h2>Preparazione</h2>
              <b>{preparing.length}</b>
            </header>
            <div className="kds-column-body">
              {preparing.map((order) => (
                <KitchenTicket key={order.id} {...ticketProps(order)} />
              ))}
              {preparing.length === 0 && <p className="kds-column-empty">Niente in preparazione</p>}
            </div>
          </section>
          <section className="kds-column tone-ready">
            <header>
              <h2>Pronti</h2>
              <b>{ready.length}</b>
            </header>
            <div className="kds-column-body">
              {ready.map((order) => (
                <KitchenTicket key={order.id} {...ticketProps(order)} />
              ))}
              {ready.length === 0 && <p className="kds-column-empty">Gli ordini pronti appariranno qui</p>}
            </div>
          </section>
        </div>
      )}

      {tab === 'scheduled' && (
        <div className="kds-list-panel">
          {scheduled.length === 0 ? (
            <div className="kds-empty-panel">
              <h2>Nessun ordine programmato</h2>
              <p>Gli ordini con ritiro più avanti restano qui finché non è il momento di prepararli.</p>
            </div>
          ) : (
            <div className="kds-list-grid">
              {scheduled.map((order) => (
                <KitchenTicket key={order.id} {...ticketProps(order)} />
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'history' && (
        <div className="kds-list-panel">
          {history.length === 0 ? (
            <div className="kds-empty-panel">
              <h2>Storico vuoto</h2>
              <p>Qui trovi gli ordini consegnati o rifiutati.</p>
            </div>
          ) : (
            <div className="kds-list-grid">
              {history.map((order) => (
                <KitchenTicket key={order.id} {...ticketProps(order)} />
              ))}
            </div>
          )}
        </div>
      )}

      <footer className="kds-footer">
        <span>Aggiornamento automatico ogni 7 secondi</span>
        <span>
          {formatOrderTime(new Date(now).toISOString())} · Modalità demo
          {history[0] ? ` · Ultimo: ${kitchenStatusLabels[history[0].status]}` : ''}
        </span>
      </footer>

      {productionOpen && (
        <div className="kds-production-overlay" role="dialog" aria-modal="true" aria-label="Da preparare">
          <div className="kds-production-panel">
            <header>
              <div>
                <h2>
                  <ChefHat size={18} /> Da preparare
                </h2>
                <p>Riepilogo degli ordini in lavorazione</p>
              </div>
              <button type="button" className="kds-icon-btn" onClick={() => setProductionOpen(false)} aria-label="Chiudi">
                <X size={18} />
              </button>
            </header>
            {production.length === 0 ? (
              <p className="kds-column-empty">Nessun prodotto da preparare al momento.</p>
            ) : (
              <ul className="kds-production-list">
                {production.map((row) => (
                  <li key={row.key}>
                    <strong>{row.quantity}×</strong>
                    <span>{row.name}</span>
                    <i style={{ width: `${Math.min(100, row.quantity * 12)}%` }} />
                  </li>
                ))}
              </ul>
            )}
            <footer>
              <span>Totale da preparare</span>
              <strong>
                {productionTotal} {productionTotal === 1 ? 'prodotto' : 'prodotti'}
              </strong>
            </footer>
          </div>
        </div>
      )}
    </div>
  );
}
