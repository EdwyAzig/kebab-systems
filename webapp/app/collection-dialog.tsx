'use client';
import { useState } from 'react';
import { Wallet } from 'lucide-react';
import type { Order } from '../lib/domain';
import { euro } from '../lib/catalog';
import { pickupLabel } from '../lib/order-display';
import type { TransitionOptions } from '../lib/order-transition';
import Modal from './ui/modal';

export default function CollectionDialog({ order, busy, onClose, onConfirm }: { order: Order; busy: boolean; onClose: () => void; onConfirm: (collection: NonNullable<TransitionOptions['collection']>) => void }) {
  const [override, setOverride] = useState(false);
  const [reason, setReason] = useState('');
  return <Modal title={`Ritiro ${pickupLabel(order)}`} icon={Wallet} onClose={() => { if (!busy) onClose(); }}>
    <p className="collection-amount"><strong>{euro(order.totalCents)}</strong> da incassare</p>
    <p>Conferma solo dopo aver ricevuto il pagamento al banco.</p>
    <button className="primary full" disabled={busy} onClick={() => onConfirm({ mode: 'paid' })}>{busy ? 'Salvataggio…' : 'Ho incassato · conferma ritiro'}</button>
    <details className="collection-override" open={override} onToggle={event => setOverride(event.currentTarget.open)}><summary>Consegna senza incasso</summary><p>Il pagamento resterà «Da pagare». Il motivo sarà registrato nella comanda.</p><label className="field">Motivo<textarea maxLength={160} value={reason} onChange={event => setReason(event.target.value)} /></label><button className="secondary full" disabled={busy || reason.trim().length < 5} onClick={() => onConfirm({ mode: 'unpaid_override', reason })}>Conferma consegna senza incasso</button></details>
  </Modal>;
}
