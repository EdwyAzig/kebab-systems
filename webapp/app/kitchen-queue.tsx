'use client';
import { useDemo } from './workspace-client';
import { paymentLabel } from '../lib/payment-display';
import { AlertCircle, ChevronRight, Clock3, MessageSquare } from 'lucide-react';
import type { Order } from '../lib/domain';
import { kitchenAttention, kitchenPickupLabel, kitchenTimer, prepProgress, isScheduledHeld } from '../lib/kitchen';
import { formatOrderTime, kitchenStatusLabels } from '../lib/order-display';

export default function KitchenQueue({ orders, now, preparationMinutes, savingIds, ticketErrors, connected, onOpen, onAccept }: {
  orders: Order[]; now: number; preparationMinutes: number; savingIds: Set<string>; connected: boolean; ticketErrors: Record<string, string>;
  onOpen: (order: Order) => void; onAccept: (order: Order) => void;
}) {
  const demo = useDemo();
  return <div className="order-queue">{orders.map(order => {
    const busy = savingIds.has(order.id) || !connected;
    const scheduled = isScheduledHeld(order, preparationMinutes, now);
    const timer = kitchenTimer(order, 5, now); const reminder = kitchenAttention(order, preparationMinutes, now);
    const progress = prepProgress(order);
    return <article className={'queue-ticket status-' + order.status + (reminder ? ' needs-attention' : '')} key={order.id} aria-label={'Comanda ' + kitchenPickupLabel(order)}>
      <button className="queue-open" onClick={() => onOpen(order)} aria-label={'Apri ordine ' + kitchenPickupLabel(order)}>
        <header><span><strong>{kitchenPickupLabel(order)}</strong><small>{order.customerName}</small></span><span className={'queue-clock tone-' + timer.tone}><b><Clock3 size={14} />{formatOrderTime(order.pickup)}</b><small>{timer.label}</small></span></header>
        <div className="queue-status"><span>{scheduled ? order.acknowledgedAt ? 'Programmato · confermato' : 'Programmato · da confermare' : kitchenStatusLabels[order.status]}</span><small>{order.lines.reduce((sum, line) => sum + line.quantity, 0)} {order.lines.reduce((sum, line) => sum + line.quantity, 0) === 1 ? 'prodotto' : 'prodotti'}{order.status === 'preparing' ? ' · ' + progress.complete + '/' + progress.total + ' righe preparate' : ''}</small></div>
        <ul className="queue-lines">{order.lines.slice(0, 3).map((line, index) => <li key={index}><b>{line.quantity}×</b><span>{line.name}{line.choices.length > 0 && <small>{line.choices.slice(0, 2).join(' · ')}</small>}</span></li>)}</ul>
        {order.lines.length > 3 && <p className="queue-more-lines">+{order.lines.length - 3} altre righe · apri la comanda</p>}
        {order.lines.some(line => line.omitted.length) && <div className="queue-warning"><AlertCircle size={15} /><span>{order.lines.flatMap(line => line.omitted.map(omit => line.name + ': ' + omit)).join(' · ')}</span></div>}
        {(order.customerNote || order.lines.some(line => line.note)) && <div className="queue-warning note"><MessageSquare size={15} /><span>{[order.customerNote, ...order.lines.filter(line => line.note).map(line => line.name + ': ' + line.note)].filter(Boolean).join(' · ')}</span></div>}
        {order.requiresAdultAccount && !order.customerAgeVerifiedAt && order.status !== 'collected' && order.status !== 'rejected' && <p className="queue-reminder"><AlertCircle size={14} />Controllo maggiore età al ritiro</p>}
        {reminder && <p className="queue-reminder"><AlertCircle size={14} />{reminder}</p>}
      </button>
      {ticketErrors[order.id] && <p className="error-text" role="alert">{ticketErrors[order.id]}</p>}
      <footer><span className={order.paymentStatus === 'paid' ? 'paid' : ''}>{paymentLabel(order, demo)}</span>{order.status === 'received' ? <button className="primary" disabled={busy || Boolean(scheduled && order.acknowledgedAt) || Boolean(order.paymentProvider && order.paymentStatus !== 'paid')} onClick={() => onAccept(order)}>{scheduled ? order.acknowledgedAt ? 'Confermato' : 'Conferma' : 'Accetta'}</button> : <button className="queue-detail-action" onClick={() => onOpen(order)}>{order.status === 'preparing' ? 'Apri e completa' : order.status === 'ready' ? 'Controlla ritiro' : 'Dettagli'}<ChevronRight size={17} /></button>}</footer>
    </article>;
  })}</div>;
}
