'use client';
import { useState } from 'react';
import { useDemo } from './workspace-client';
import { paymentLabel } from '../lib/payment-display';

import { ArrowLeft, Bell, BellOff, Check, Clock3, HelpCircle, Store, Wallet } from 'lucide-react';
import { euro } from '../lib/catalog';
import type { Settings } from '../lib/catalog';
import type { Order, OrderStatus } from '../lib/domain';
import {
  estimatedPickupRange,
  formatOrderTime,
  isPickupLate,
  orderStatusLabels,
  orderStatusMessages,
  orderStatusTone,
  pickupLabel,
  trackingSteps,
} from '../lib/order-display';
import OrderPayment from './order-payment';
import PickupLocation from './pickup-location';
import OrderLineThumb from './order-line-thumb';
import OrderStatusBadge from './order-status-badge';

export default function OrderTrackingPage({
  order,
  settings,
  onBack,
  onHelp,
  onReorder,
  onContinueMenu,
  freshlyConfirmed = false,
  readySound = false,
  onToggleReadySound,
}: {
  order: Order;
  settings: Settings;
  onBack: () => void;
  onHelp: () => void;
  onReorder?: () => void;
  onContinueMenu?: () => void;
  freshlyConfirmed?: boolean;
  readySound?: boolean;
  onToggleReadySound?: () => void;
}) {
  const demo = useDemo();
  const [observedStep, setObservedStep] = useState({ orderId: order.id, status: order.status, changed: false });
  if (observedStep.orderId !== order.id || observedStep.status !== order.status) {
    setObservedStep({ orderId: order.id, status: order.status, changed: observedStep.orderId === order.id });
  }
  const position = trackingSteps.indexOf(order.status);
  const late = isPickupLate(order);
  const pickupDigits = pickupLabel(order).replace(/^#/, '');
  const unpaid = order.paymentStatus === 'unpaid';
  const showSound = Boolean(onToggleReadySound) && (order.status === 'received' || order.status === 'preparing' || order.status === 'ready');

  return (
    <section className={`order-tracking-page tone-${orderStatusTone[order.status]}${late ? ' late' : ''}`}>
      <header className="order-tracking-nav">
        <button type="button" className="text-button" onClick={onBack} aria-label="Torna agli ordini">
          <ArrowLeft size={18} /> Dettagli ordine
        </button>
        <OrderStatusBadge status={order.status} />
      </header>

      {order.paymentProvider && unpaid && order.status !== 'rejected' && <OrderPayment key={order.id} order={order} autoStart={freshlyConfirmed}/>}
      {showSound && (
        <button
          type="button"
          className={`customer-orders-sound tracking-sound${readySound ? ' is-on' : ''}`}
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
      )}

      <div className={`order-tracking-hero status-${order.status}`}>
        <h1>{heroTitle(order, freshlyConfirmed)}</h1>
        <p>{heroMessage(order, settings.name)}</p>
      </div>

      {order.status !== 'rejected' && (
        <div className="pickup-number-card" aria-live="polite">
          <span>Il tuo numero di ritiro</span>
          <strong>{pickupDigits}</strong>
          <small>{order.status === 'ready' ? 'Mostra questo numero al personale' : 'Lo comunicherai al banco al ritiro'}</small>
          {!order.paymentProvider && order.requiresAdultAccount && !order.customerAgeVerifiedAt && order.status !== 'collected' && <small>Porta un documento per il controllo della maggiore età.</small>}
        </div>
      )}

      {order.status !== 'rejected' && (
        <ol className="order-tracking-steps">
          {trackingSteps.map((step, index) => {
            const done = index <= position;
            const current = index === position;
            const stamp = order.statusAt?.[step];
            return (
              <li key={step} className={done ? 'complete' : ''} aria-current={current ? 'step' : undefined}>
                <span className={current && observedStep.changed ? 'step-dot is-updated' : 'step-dot'}>{done && !current ? <Check size={12} /> : null}</span>
                <div>
                  <strong>{shortStep(step)}</strong>
                  <small>{stamp ? formatOrderTime(stamp) : '—'}</small>
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {order.status !== 'rejected' && (
        <div className={`order-pickup-eta${late ? ' late' : ''}`}>
          <Clock3 size={20} />
          <div>
            <strong>Ritiro alle {formatOrderTime(order.pickup)}</strong>
            {late && <span>La stima è stata superata: chiedi al banco.</span>}
          </div>
        </div>
      )}

      <PickupLocation settings={settings} />
      <div className="order-store-chip">
        <Store size={18} />
        <div>
          <strong>{settings.name}</strong>
          <span>Ritiro presso il locale{demo ? ' · Ordine di prova' : ''}</span>
        </div>
      </div>

      <div className="order-tracking-lines">
        <h2>Il tuo ordine</h2>
        {order.lines.map((line, index) => (
          <article key={index} className="order-tracking-line">
            <OrderLineThumb line={line} settings={settings} />
            <div>
              <strong>{line.quantity}× {line.name}</strong>
              <p>{line.choices.join(' · ') || 'Ricetta base'}</p>
              {line.omitted.length > 0 && <b className="omitted">{line.omitted.join(' · ')}</b>}
              {line.note && <small>Nota: {line.note}</small>}
            </div>
            <span>{euro(line.totalCents)}</span>
          </article>
        ))}
        {Boolean(order.discountCents) && <div className="order-tracking-discount"><span>Sconto {order.promotionCode ?? order.rewardCode}</span><strong>−{euro(order.discountCents ?? 0)}</strong></div>}
        <div className="order-tracking-total">
          <span>Totale ordine</span>
          <strong>{euro(order.totalCents)}</strong>
        </div>
      </div>

      <div className={`order-payment-card ${order.paymentStatus}`}>
        <Wallet size={20} />
        <div>
          <strong>{unpaid ? 'Pagamento al ritiro' : order.paymentStatus === 'refunded' ? 'Rimborso' : 'Pagamento registrato'}</strong>
          <span>{paymentLabel(order, demo)}</span>
        </div>
        <em>{unpaid ? 'Da pagare' : order.paymentStatus === 'refunded' ? 'Rimborsato' : 'Pagato'}</em>
      </div>

      {freshlyConfirmed && order.status === 'received' && (
        <button type="button" className="primary full" onClick={onBack}>
          Segui il tuo ordine
        </button>
      )}

      {freshlyConfirmed && onContinueMenu && (
        <button type="button" className="secondary full" onClick={onContinueMenu}>
          Continua a esplorare il menù
        </button>
      )}

      {order.status === 'collected' && onReorder && (
        <button type="button" className="primary full" onClick={onReorder}>Ordina di nuovo</button>
      )}

      <button type="button" className="secondary full order-help-button" onClick={onHelp}>
        <HelpCircle size={18} /> Hai bisogno di aiuto?
      </button>
    </section>
  );
}

function shortStep(step: OrderStatus) {
  return ({ received: 'Ricevuto', preparing: 'Preparazione', ready: 'Pronto', collected: 'Ritirato' } as const)[step as Exclude<OrderStatus, 'rejected'>] ?? orderStatusLabels[step];
}

function heroTitle(order: Order, freshlyConfirmed = false) {
  if (order.status === 'ready') return 'Il tuo ordine è pronto!';
  if (order.status === 'rejected') return 'Ordine annullato';
  if (order.status === 'collected') return 'Ordine ritirato';
  if (order.status === 'preparing') return 'Stiamo preparando';
  return freshlyConfirmed ? 'Ordine confermato!' : 'Ordine ricevuto';
}

function heroMessage(order: Order, venueName: string) {
  if (order.status === 'ready') return `Puoi ritirarlo al banco di ${venueName}.`;
  if (order.status === 'rejected') return order.rejectionReason ?? orderStatusMessages.rejected;
  return orderStatusMessages[order.status];
}
