'use client';
import { useDemo } from './workspace-client';
import { paymentLabel } from '../lib/payment-display';

import { useEffect, useState } from 'react';
import { Check, ChefHat, Clock3, PackageCheck, RotateCcw, ShieldCheck, ShoppingBag, Smartphone, Store, Wallet } from 'lucide-react';
import type { Order } from '../lib/domain';
import { channelLabel, kitchenPickupLabel, kitchenTimer, prepProgress, structureLineChoices } from '../lib/kitchen';
import { formatOrderTime } from '../lib/order-display';

export default function KitchenTicket({ order, saveError, busy, compact, packingEnabled, accessoriesRequired, onPacking, onAccept, scheduled, onAcknowledge, onReject, onReady, onCollect, onPay, onVerifyAge, onUndo, onBumpPickup, onToggleLine }: {
  order: Order; saveError?: string; busy: boolean; scheduled?: boolean; onAcknowledge?: () => void; compact?: boolean;
  onAccept: () => void; onReject: () => void; onReady: () => void; onCollect: () => void;
  onPay: () => void; onVerifyAge: () => void; onUndo: () => void; onBumpPickup: (minutes: number) => void; onToggleLine: (index: number) => void;
  packingEnabled: boolean; accessoriesRequired: boolean; onPacking: (checked: number[], accessories: boolean) => void;
}) {
  const demo = useDemo();
  const paymentPending = Boolean(order.paymentProvider && order.paymentStatus !== 'paid');
  const showAge = order.requiresAdultAccount && order.status !== 'collected' && order.status !== 'rejected';
  const agePending = showAge && !order.customerAgeVerifiedAt;
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer); }, []);
  const timer = kitchenTimer(order, 5, now);
  const progress = prepProgress(order);
  const active = !paymentPending && ['received', 'preparing'].includes(order.status);
  const packingComplete = !packingEnabled || (order.lines.every((_, index) => order.packingChecked?.includes(index)) && (!accessoriesRequired || order.packingAccessories));
  return <article className={`kds-ticket ${timer.tone === 'late' ? 'is-late' : ''} ${compact ? 'compact' : ''}`} aria-label={`Ordine ${kitchenPickupLabel(order)}`}>
    <header className={`kds-ticket-head tone-${timer.tone}`}><div><strong className="kds-ticket-number">{kitchenPickupLabel(order)}</strong><span className="kds-ticket-channel">{order.channel === 'counter' ? <Store size={14} /> : <Smartphone size={14} />}{channelLabel(order)} · {order.customerName}</span></div><div className="kds-ticket-timer"><em>{timer.label}</em><small>{timer.detail}</small><small>Ritiro {formatOrderTime(order.pickup)}</small></div></header>
    <div className="kds-ticket-lines">{order.lines.map((line, index) => {
      const done = order.prepDone?.includes(index) ?? false;
      return <section className={`kds-line ${done ? 'done' : ''}`} key={index}><div className="kds-line-main"><strong>{line.quantity}× {line.name}</strong>{active && <button type="button" className={`kds-line-check ${done ? 'checked' : ''}`} aria-label={`Preparato ${line.name}`} aria-pressed={done} disabled={busy} onClick={() => onToggleLine(index)}>{done && <Check size={17} />}</button>}</div><ul className="kds-line-meta">{structureLineChoices(line).map((choice, i) => <li key={i} className={`kds-choice-${choice.kind}`}>{choice.value ? <><span>{choice.label}</span>{choice.value}</> : choice.label}</li>)}</ul>{line.note && <p className="kds-line-note">{line.note}</p>}</section>;
    })}</div>
    {saveError && <p className="error-text" role="alert">{saveError}</p>}
    {order.customerNote && <div className="kds-customer-note"><span>Nota per il locale</span><p>{order.customerNote}</p></div>}
    {active && <div className="kds-progress"><span>{progress.complete} di {progress.total} righe preparate</span><div className="kds-progress-bar"><i style={{ width: `${progress.ratio * 100}%` }} /></div></div>}
    {active && packingEnabled && <section className="packing-checklist"><h4><PackageCheck size={17} />Controllo del sacchetto</h4>{order.lines.map((line, index) => <label key={index}><input type="checkbox" disabled={busy} checked={order.packingChecked?.includes(index) ?? false} onChange={() => onPacking(order.packingChecked?.includes(index) ? order.packingChecked.filter(i => i !== index) : [...(order.packingChecked ?? []), index], order.packingAccessories ?? false)} /><span>{line.quantity}× {line.name}</span></label>)}{accessoriesRequired && <label><input type="checkbox" disabled={busy} checked={order.packingAccessories ?? false} onChange={event => onPacking(order.packingChecked ?? [], event.target.checked)} /><span>Salse, posate e tovaglioli verificati</span></label>}<p>{packingComplete ? 'Sacchetto verificato.' : 'Completa i controlli per segnare l’ordine pronto.'}</p></section>}
    {showAge && <div className="kds-age-check">
      <ShieldCheck size={18} aria-hidden="true" />
      {agePending ? <div>
        <strong>Controllo maggiore età</strong>
        <p>Controlla il documento di persona. Conferma se il cliente ha almeno 18 anni.</p>
        <button type="button" className="secondary" disabled={busy} onClick={onVerifyAge}>Conferma maggiore età</button>
      </div> : <strong>Account contrassegnato come maggiorenne</strong>}
    </div>}
    <div className={`kds-payment ${order.paymentStatus}`}><Wallet size={17} /><span>{paymentLabel(order, demo)}</span>{order.paymentStatus === 'unpaid' && !order.paymentProvider && <button className="text-button" disabled={busy || agePending} onClick={onPay}>Segna pagato</button>}</div>
    {order.collection?.mode === 'unpaid_override' && <p className="error-text">Consegnato senza incasso: {order.collection.reason}</p>}
    {!['collected', 'rejected'].includes(order.status) && <div className="kds-pickup-tools"><Clock3 size={16} /><button className="secondary" disabled={busy} onClick={() => onBumpPickup(5)}>+5 min</button><button className="secondary" disabled={busy} onClick={() => onBumpPickup(10)}>+10 min</button>{order.status !== 'received' && <button className="kds-icon-btn" aria-label="Annulla ultimo passaggio" disabled={busy} onClick={onUndo}><RotateCcw size={16} /></button>}</div>}
    <div className="kds-ticket-actions">{order.status === 'received' && scheduled && <p className="scheduled-ticket-note">Programmato · ritiro alle {formatOrderTime(order.pickup)}{order.acknowledgedAt ? ' · Confermato' : ' · Da confermare'}</p>}{order.status === 'received' && <><button className="secondary" disabled={busy} onClick={onReject}>Rifiuta</button><button className="primary" disabled={busy || paymentPending || Boolean(scheduled && order.acknowledgedAt)} onClick={scheduled ? onAcknowledge : onAccept}><ChefHat size={17} />{scheduled ? order.acknowledgedAt ? 'Confermato · in attesa' : 'Conferma programmato' : 'Accetta e prepara'}</button></>}{order.status === 'preparing' && <button className="primary full" disabled={busy || !packingComplete} onClick={onReady}><Check size={17} />Segna pronto</button>}{order.status === 'ready' && <button className="primary full" disabled={busy || agePending} onClick={onCollect}><ShoppingBag size={17} />{order.paymentStatus === 'unpaid' ? 'Incassa e conferma ritiro' : 'Conferma ritiro'}</button>}{order.status === 'rejected' && <p className="error-text">{order.rejectionReason}</p>}</div>
  </article>;
}
