'use client';

import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, RotateCcw, ShoppingBag } from 'lucide-react';
import { euro } from '../lib/catalog';
import type { Order } from '../lib/domain';
import { pickupLabel } from '../lib/order-display';
import { formatMoneyDelta, type ReorderPlan } from '../lib/reorder';
import Modal from './ui/modal';

type Phase = 'checking' | 'ready';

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
  const [phase, setPhase] = useState<Phase>('checking');
  const [progress, setProgress] = useState(8);
  const canAdd = plan.lines.length > 0;
  const delta = plan.deltaCents;
  const hasIssues = plan.changes.length > 0 || plan.skipped.length > 0;

  useEffect(() => {
    const reduce = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setProgress(100);
      setPhase('ready');
      return;
    }
    const started = performance.now();
    const duration = 1450;
    let frame = 0;
    function tick(now: number) {
      const t = Math.min(1, (now - started) / duration);
      const eased = 1 - (1 - t) ** 3;
      setProgress(8 + eased * 92);
      if (t < 1) frame = requestAnimationFrame(tick);
      else setPhase('ready');
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <Modal title={`Ordina di nuovo ${pickupLabel(order)}`} onClose={onClose} icon={RotateCcw} className="reorder-modal">
      <div className={`reorder-dialog phase-${phase}`}>
        {phase === 'checking' ? (
          <div className="reorder-checking" role="status" aria-live="polite">
            <p className="reorder-lead">Controlliamo disponibilità e prezzi attuali…</p>
            <div className="reorder-bar" aria-hidden="true">
              <i style={{ width: `${progress}%` }} />
            </div>
            <ul className="reorder-check-steps">
              <li className={progress > 20 ? 'done' : ''}>Prodotti e personalizzazioni</li>
              <li className={progress > 55 ? 'done' : ''}>Disponibilità nel menù</li>
              <li className={progress > 85 ? 'done' : ''}>Prezzi aggiornati</li>
            </ul>
          </div>
        ) : (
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
        )}
      </div>
    </Modal>
  );
}
