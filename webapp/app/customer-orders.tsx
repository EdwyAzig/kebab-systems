'use client';

import { ArrowRight, RefreshCw, RotateCcw, ShoppingBag } from 'lucide-react';
import { euro } from '../lib/catalog';
import type { Settings } from '../lib/catalog';
import type { Order } from '../lib/domain';
import {
  formatOrderDayTime,
  formatPickupNumber,
  isActiveOrder,
  isPickupLate,
  lineSummary,
  orderStatusTone,
  pickupLabel,
  productCount,
} from '../lib/order-display';
import OrderLineThumb from './order-line-thumb';
import OrderStatusBadge from './order-status-badge';

type Tab = 'active' | 'history';

function orderTitle(order: Order) {
  const count = productCount(order);
  if (order.lines.length === 1) return `${order.lines[0].quantity}× ${order.lines[0].name}`;
  const first = order.lines[0]?.name ?? 'Ordine';
  const extra = order.lines.length - 1;
  return extra === 1 ? `${first} e 1 altro` : `${first} e altri ${extra}`;
}

function orderSubtitle(order: Order) {
  if (order.lines.length === 1) return lineSummary(order.lines[0].choices, order.lines[0].omitted);
  return `${productCount(order)} prodotti · ${order.lines.map((line) => line.name).join(' · ')}`;
}

export default function CustomerOrders({
  orders,
  settings,
  loading,
  tab,
  onTab,
  onOpen,
  onReorder,
  onBrowseMenu,
}: {
  orders: Order[];
  settings: Settings;
  loading: boolean;
  tab: Tab;
  onTab: (tab: Tab) => void;
  onOpen: (id: string) => void;
  onReorder: (order: Order) => void;
  onBrowseMenu: () => void;
}) {
  const active = orders.filter(isActiveOrder);
  const history = orders.filter((o) => !isActiveOrder(o));
  const list = tab === 'active' ? active : history;

  return (
    <section className="customer-orders" aria-labelledby="customer-orders-title">
      <div className="customer-orders-shell">
        <header className="customer-orders-hero">
          <p className="customer-orders-kicker">Il tuo percorso</p>
          <h1 id="customer-orders-title">I miei ordini</h1>
          <p>Segui i tuoi ordini e ritrova i tuoi piatti preferiti.</p>
        </header>

        <div className="customer-orders-tabs" role="tablist" aria-label="Sezioni ordini">
          <button type="button" role="tab" aria-selected={tab === 'active'} className={tab === 'active' ? 'active' : ''} onClick={() => onTab('active')}>
            In corso{active.length > 0 && <b>{active.length}</b>}
          </button>
          <button type="button" role="tab" aria-selected={tab === 'history'} className={tab === 'history' ? 'active' : ''} onClick={() => onTab('history')}>
            Storico{history.length > 0 && <b>{history.length}</b>}
          </button>
        </div>

        {loading && orders.length === 0 ? (
          <div className="customer-orders-loading" role="status">
            <RefreshCw size={22} className="spin" />
            <p>Carico i tuoi ordini…</p>
          </div>
        ) : list.length === 0 ? (
          <div className="customer-orders-empty">
            <ShoppingBag size={36} strokeWidth={1.35} />
            <h2>{tab === 'active' ? 'Nessun ordine in corso' : 'Nessun ordine nello storico'}</h2>
            <p>{tab === 'active' ? 'Quando confermi un ordine lo ritrovi qui, con il numero di ritiro.' : 'Gli ordini ritirati o annullati compaiono qui per riordinare facilmente.'}</p>
            <button type="button" className="primary" onClick={onBrowseMenu}>Torna al menu</button>
          </div>
        ) : (
          <div className="customer-orders-list">
            {list.map((order) => {
              const ready = order.status === 'ready';
              const late = isPickupLate(order);
              const digits = formatPickupNumber(order.pickupNumber) ?? pickupLabel(order).replace(/^#/, '');
              return (
                <article key={order.id} className={`customer-order-card tone-${orderStatusTone[order.status]}${ready ? ' is-ready' : ''}${late ? ' late' : ''}`}>
                  <div className="customer-order-card-top">
                    <span className="customer-order-code">{pickupLabel(order)}</span>
                    <OrderStatusBadge status={order.status} />
                  </div>

                  {tab === 'active' ? (
                    <>
                      <button type="button" className="customer-order-main" onClick={() => onOpen(order.id)}>
                        <OrderLineThumb line={order.lines[0]} settings={settings} />
                        <div className="customer-order-main-copy">
                          <strong>{orderTitle(order)}</strong>
                          <span>{orderSubtitle(order)}</span>
                          <small>{formatOrderDayTime(order.createdAt)} · Ritiro al banco{late ? ' · Stima superata' : ''}</small>
                        </div>
                        <b className="customer-order-price">{euro(order.totalCents)}</b>
                      </button>

                      {ready ? (
                        <div className="customer-order-ready-block">
                          <div className="customer-order-pickup" aria-label={`Numero di ritiro ${digits}`}>
                            <div className="customer-order-pickup-number">
                              <span>Ritiro</span>
                              <strong>{digits}</strong>
                            </div>
                            <p>Mostra questo numero al personale del banco.</p>
                          </div>
                          <button type="button" className="primary customer-order-cta" onClick={() => onOpen(order.id)}>
                            Segui il tuo ordine <ArrowRight size={17} />
                          </button>
                        </div>
                      ) : (
                        <button type="button" className="customer-order-link" onClick={() => onOpen(order.id)}>
                          Segui lo stato <ArrowRight size={16} />
                        </button>
                      )}
                    </>
                  ) : (
                    <>
                      <button type="button" className="customer-order-history" onClick={() => onOpen(order.id)}>
                        <OrderLineThumb line={order.lines[0]} settings={settings} />
                        <div className="customer-order-main-copy">
                          <strong>{orderTitle(order)}</strong>
                          <small>{formatOrderDayTime(order.createdAt)} · {productCount(order)} {productCount(order) === 1 ? 'prodotto' : 'prodotti'}</small>
                        </div>
                        <b className="customer-order-price">{euro(order.totalCents)}</b>
                      </button>
                      <div className="customer-order-actions">
                        <button type="button" className="secondary" onClick={() => onOpen(order.id)}>Dettagli</button>
                        <button type="button" className="secondary accent" onClick={() => onReorder(order)} disabled={order.status === 'rejected'}>
                          <RotateCcw size={15} /> Ordina di nuovo
                        </button>
                      </div>
                    </>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
