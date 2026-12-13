'use client';

import { AlertTriangle, CheckCircle2, RotateCcw, ShoppingBag } from 'lucide-react';
import { euro } from '../lib/catalog';
import type { Order } from '../lib/domain';
import { pickupLabel } from '../lib/order-display';
import { formatMoneyDelta, type ReorderPlan } from '../lib/reorder';
import Modal from './ui/modal';

export default function ReorderDialog({
  order,
  plan,
  onConfirm,
  onClose,
}: {
  order: Order;
  plan: ReorderPlan;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const canAdd = plan.lines.length > 0;
  const delta = plan.deltaCents;
  const hasIssues = plan.changes.length > 0 || plan.skipped.length > 0;

  return (
    <Modal title={`Ordina di nuovo ${pickupLabel(order)}`} onClose={onClose} icon={RotateCcw} className="reorder-modal">
      <div className="reorder-result" role="status" aria-live="polite">
        {!hasIssues ? (
          <div className="reorder-banner ok">
            <CheckCircle2 size={20} />
            <div>
              <strong>Nessuna modifica</strong>
              <span>Tutto uguale all’ordine originale.</span>
            </div>
          </div>
        ) : (
          <div className={`reorder-banner ${canAdd ? 'warn' : 'error'}`}>
            <AlertTriangle size={20} />
            <div>
              <strong>{canAdd ? 'Ci sono aggiornamenti' : 'Non si può riordinare così'}</strong>
              <span>{canAdd ? 'Controlla le differenze prima di continuare.' : 'Nessun prodotto di questo ordine è ancora disponibile.'}</span>
            </div>
          </div>
        )}

        {hasIssues && (
          <ul className="reorder-changes">
            {plan.changes.map((change, i) => <li key={i}>{change.message}</li>)}
          </ul>
        )}

        <div className="reorder-totals">
          <div>
            <span>Ordine originale</span>
            <b>{euro(plan.previousTotalCents)}</b>
          </div>
          <div>
            <span>Totale attuale</span>
            <b>{euro(plan.nextTotalCents)}</b>
          </div>
          <div className={`reorder-delta ${delta > 0 ? 'up' : delta < 0 ? 'down' : 'same'}`}>
            <span>Differenza</span>
            <strong>
              {delta === 0 ? 'Nessuna' : delta > 0 ? `Extra ${formatMoneyDelta(delta)}` : `Risparmio ${formatMoneyDelta(delta)}`}
            </strong>
          </div>
        </div>

        <div className="reorder-actions">
          <button type="button" className="primary full" disabled={!canAdd} onClick={onConfirm}>
            <ShoppingBag size={17} /> Aggiungi al carrello
          </button>
          <button type="button" className="secondary full" onClick={onClose}>Annulla</button>
        </div>
      </div>
    </Modal>
  );
}
