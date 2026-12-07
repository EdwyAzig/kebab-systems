'use client';

import { ArrowRight, Bell, BellOff, Clock3, RefreshCw, RotateCcw, ShoppingBag } from 'lucide-react';
import { euro } from '../lib/catalog';
import type { Settings } from '../lib/catalog';
import type { Order } from '../lib/domain';
import {
  estimatedPickupRange,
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
import PickupLocation from './pickup-location';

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

function OrderThumbs({ order, settings }: { order: Order; settings: Settings }) {
  const visible = order.lines.slice(0, 3);
  const extra = order.lines.length - visible.length;
  return (
    <div className={`customer-order-thumbs${visible.length > 1 ? ' stacked' : ''}`} aria-hidden="true">
      {visible.map((line, index) => (
        <div key={`${order.id}-${line.productId}-${index}`} className="customer-order-thumb-slot" style={{ zIndex: visible.length - index }}>
          <OrderLineThumb line={line} settings={settings} />
        </div>
      ))}
      {extra > 0 && <span className="customer-order-thumb-more">+{extra}</span>}
    </div>
  );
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
  readySound,
  onToggleReadySound,
}: {
  orders: Order[];
  settings: Settings;
  loading: boolean;
  tab: Tab;
  onTab: (tab: Tab) => void;
  onOpen: (id: string) => void;
  onReorder: (order: Order) => void;
  onBrowseMenu: () => void;
  readySound: boolean;
  onToggleReadySound: () => void;
}) {
  const active = orders.filter(isActiveOrder);
  const history = orders.filter((o) => !isActiveOrder(o));
  const list = tab === 'active' ? active : history;

  return (
    <section className="customer-orders" aria-labelledby="customer-orders-title">
      <div className="customer-orders-shell">
        <header className="customer-orders-hero">
          <div className="customer-orders-hero-copy">
            <p className="customer-orders-kicker">Il tuo percorso</p>
            <h1 id="customer-orders-title">I miei ordini</h1>
            <p>Segui i ritiri in corso e riordina i tuoi piatti preferiti.</p>
          </div>
          <button
            type="button"
            className={`customer-orders-sound${readySound ? ' is-on' : ''}`}
            aria-pressed={readySound}
            onClick={onToggleReadySound}
          >
            <span className="customer-orders-sound-icon">{readySound ? <Bell size={16} /> : <BellOff size={16} />}</span>
            <span className="customer-orders-sound-copy">
              <strong>{readySound ? 'Avviso attivo' : 'Avviso al pronto'}</strong>
              <small>{readySound ? 'Suono quando è al banco' : 'Attiva un suono al ritiro'}</small>
            </span>
            <span className="customer-orders-sound-switch" aria-hidden="true"><i /></span>
          </button>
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
            <span className="customer-orders-empty-icon"><ShoppingBag size={28} strokeWidth={1.4} /></span>
            <h2>{tab === 'active' ? 'Nessun ordine in corso' : 'Nessun ordine nello storico'}</h2>
            <p>{tab === 'active' ? 'Quando confermi un ordine lo ritrovi qui, con il numero di ritiro.' : 'Gli ordini ritirati o annullati compaiono qui per riordinare facilmente.'}</p>
            <button type="button" className="primary" onClick={onBrowseMenu}>Torna al menu</button>
          </div>
        ) : (
          <div className={`customer-orders-list${tab === 'history' ? ' is-history' : ''}`}>
            {list.map((order) => {
              const ready = order.status === 'ready';
              const late = isPickupLate(order);
              const digits = formatPickupNumber(order.pickupNumber) ?? pickupLabel(order).replace(/^#/, '');
              const eta = estimatedPickupRange(order, settings.preparationMinutes);
              const count = productCount(order);
              return (
                <article key={order.id} className={`customer-order-card tone-${orderStatusTone[order.status]}${ready ? ' is-ready' : ''}${late ? ' late' : ''}`}>
                  <div className="customer-order-card-top">
                    <span className="customer-order-code">{pickupLabel(order)}</span>
                    <OrderStatusBadge status={order.status} />
                  </div>

                  {tab === 'active' && <PickupLocation settings={settings} />}
                  {order.status === 'rejected' && <p className="customer-rejection-reason"><strong>Il locale ha rifiutato l’ordine:</strong> {order.rejectionReason || 'Contatta il locale per i dettagli.'}</p>}
                  {tab === 'active' ? (
                    <>
                      <button type="button" className="customer-order-main" onClick={() => onOpen(order.id)}>
                        <OrderThumbs order={order} settings={settings} />
                        <div className="customer-order-main-copy">
                          <strong>{orderTitle(order)}</strong>
                          <span>{orderSubtitle(order)}</span>
                          <small>
                            <Clock3 size={12} />
                            {formatOrderDayTime(order.createdAt)}
                            <em aria-hidden="true">·</em>
                            {eta}
                          </small>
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
                        <div className="customer-order-foot">
                          <span className={`customer-order-eta${late ? ' late' : ''}`}>
                            <Clock3 size={14} />
                            {eta}
                          </span>
                          <button type="button" className="customer-order-link" onClick={() => onOpen(order.id)}>
                            Segui lo stato <ArrowRight size={16} />
                          </button>
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <button type="button" className="customer-order-history" onClick={() => onOpen(order.id)}>
                        <OrderThumbs order={order} settings={settings} />
                        <div className="customer-order-main-copy">
                          <strong>{orderTitle(order)}</strong>
                          <small>
                            {formatOrderDayTime(order.createdAt)}
                            <em aria-hidden="true">·</em>
                            {count} {count === 1 ? 'prodotto' : 'prodotti'}
                          </small>
                        </div>
                        <b className="customer-order-price">{euro(order.totalCents)}</b>
                      </button>
                      <div className="customer-order-actions">
                        <button type="button" className="text-button customer-order-details" onClick={() => onOpen(order.id)}>
                          Dettagli <ArrowRight size={15} />
                        </button>
                        {order.status === 'rejected' ? <button type="button" className="secondary accent" onClick={onBrowseMenu}>Torna al menù</button> : <button type="button" className="secondary accent" onClick={() => onReorder(order)}><RotateCcw size={15} /> Ordina di nuovo</button>}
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
