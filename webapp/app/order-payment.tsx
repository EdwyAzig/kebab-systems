'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { CreditCard, RefreshCw } from 'lucide-react';
import type { Order } from '../lib/domain';
import { apiUrl } from './api-url';
export default function OrderPayment({ order, autoStart = false }: { order: Order; autoStart?: boolean }) {
  const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [status, setStatus] = useState(''); const started = useRef(false);
  const action = useCallback(async (action: 'start' | 'verify') => {
    setBusy(true); setError('');
    try { const r = await fetch(apiUrl('order-payment'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, orderId: order.id }) }); const b = await r.json() as { error?: string; url?: string; paid?: boolean; status?: string }; if (!r.ok) throw new Error(b.error ?? 'Pagamento non disponibile.'); if (b.url) location.assign(b.url); else setStatus(b.paid || b.status === 'paid' ? 'Pagamento confermato. Aggiornamento dell’ordine…' : 'Pagamento ancora in attesa.'); }
    catch (e) { setError(e instanceof Error ? e.message : 'Pagamento non disponibile.'); } finally { setBusy(false); }
  }, [order.id]);
  useEffect(() => { if (started.current) return; started.current = true; void action(autoStart ? 'start' : 'verify'); }, [autoStart, action]);
  if (order.paymentStatus !== 'unpaid') return null;
  return <section className="order-payment-panel"><CreditCard size={26}/><div><h2>Completa il pagamento</h2><p>{order.paymentMode === 'test' ? 'Prova: nessun addebito reale.' : 'Il locale preparerà l’ordine dopo il pagamento.'}</p>{status && <p role="status">{status}</p>}{error && <p className="error-text" role="alert">{error}</p>}</div><button className="primary" disabled={busy} onClick={() => void action('start')}><CreditCard size={18}/>{busy ? 'Attendi…' : 'Paga online'}</button><button className="secondary" disabled={busy} onClick={() => void action('verify')}><RefreshCw size={17}/>Verifica</button></section>;
}
