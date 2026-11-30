'use client';

import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Info,
  MapPin,
  ShoppingBag,
  Store,
  UserRound,
  Wallet,
} from 'lucide-react';
import { euro } from '../lib/catalog';
import type { Settings } from '../lib/catalog';
import { priceLine } from '../lib/domain';
import type { CartLine, Order } from '../lib/domain';
import { loadRememberedName, persistPickupName } from '../lib/cart-storage';
import { formatSlotDayLabel, formatSlotLabel, listAvailableSlots } from '../lib/pickup-slots';
import CartContents from './cart-contents';
import PickupSelector, { type PickupMode } from './pickup-selector';

async function placeOrder(payload: Record<string, unknown>) {
  const response = await fetch('/api/studio', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'order', order: payload }),
  });
  const result = (await response.json()) as { error?: string; order: Order };
  if (!response.ok) throw new Error(result.error ?? 'Conferma non riuscita.');
  return result.order;
}

export default function CheckoutPage({
  settings,
  orders,
  cart,
  setCart,
  counterMode,
  onBack,
  onEdit,
  onSuccess,
}: {
  settings: Settings;
  orders: Order[];
  cart: CartLine[];
  setCart: (cart: CartLine[]) => void;
  counterMode: boolean;
  onBack: () => void;
  onEdit: (id: string, index: number) => void;
  onSuccess: (order: Order) => void;
}) {
  const [name, setName] = useState(() => {
    if (counterMode) return 'Cliente al banco';
    return loadRememberedName().name;
  });
  const [rememberName, setRememberName] = useState(() => (!counterMode && loadRememberedName().remember));
  const [note, setNote] = useState('');
  const [mode, setMode] = useState<PickupMode>('asap');
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [nameError, setNameError] = useState('');
  const key = useRef(crypto.randomUUID());
  const nameRef = useRef<HTMLInputElement>(null);
  const pickupRef = useRef<HTMLElement>(null);
  const summaryRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!settings.scheduledPickupEnabled && mode !== 'asap') {
      setMode('asap');
      setSelectedSlot(null);
    }
  }, [settings.scheduledPickupEnabled, mode]);

  const pickup = mode === 'asap' ? 'asap' : selectedSlot ?? '';
  useEffect(() => {
    key.current = crypto.randomUUID();
  }, [cart, name, pickup, note]);

  const lines = cart.map((line) => {
    try {
      return priceLine(settings, line);
    } catch {
      return null;
    }
  });
  const total = lines.reduce((sum, line) => sum + (line?.totalCents ?? 0), 0);
  const productCount = cart.reduce((sum, line) => sum + line.quantity, 0);
  const unavailable = lines.some((line) => !line);
  const nameValid = name.trim().length > 0 && name.trim().length <= 50;
  const slotValid = mode === 'asap' || listAvailableSlots(settings, orders).some(slot => slot.startIso === selectedSlot);
  const nextRequired = unavailable ? 'cart' : !slotValid ? 'pickup' : !nameValid ? 'name' : null;
  const canConfirm =
    cart.length > 0 &&
    !nextRequired &&
    settings.acceptingOrders &&
    !busy;
  const actionLabel = busy ? 'Conferma in corso…' : !settings.acceptingOrders ? 'Ordini in pausa' : nextRequired === 'cart' ? 'Controlla i prodotti' : nextRequired === 'pickup' ? 'Scegli l’orario' : nextRequired === 'name' ? 'Inserisci il nome' : 'Conferma ordine';
  const actionHint = nextRequired === 'cart' ? 'Rimuovi o modifica i prodotti non disponibili.' : nextRequired === 'pickup' ? 'Seleziona un orario disponibile per il ritiro.' : nextRequired === 'name' ? 'Serve un nome per chiamarti al banco.' : 'Ordine di prova · pagamento al ritiro.';

  function reveal(target: 'name' | 'pickup' | 'cart') {
    const element = target === 'name' ? nameRef.current : target === 'pickup' ? pickupRef.current : summaryRef.current;
    element?.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    if (target === 'name') nameRef.current?.focus({ preventScroll: true });
    else if (target === 'pickup') pickupRef.current?.querySelector<HTMLButtonElement>('[role="option"], [role="radio"]')?.focus({ preventScroll: true });
    else summaryRef.current?.focus({ preventScroll: true });
  }

  function continueCheckout() {
    if (nextRequired === 'name') validateName(name);
    if (nextRequired) reveal(nextRequired);
  }

  function validateName(value: string) {
    const trimmed = value.trim();
    if (!trimmed) {
      setNameError('Inserisci un nome per il ritiro.');
      return false;
    }
    if (trimmed.length > 50) {
      setNameError('Il nome può contenere al massimo 50 caratteri.');
      return false;
    }
    setNameError('');
    return true;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (!settings.acceptingOrders) { setError('Il locale ha messo in pausa gli ordini.'); return; }
    if (unavailable) { setError('Controlla i prodotti non più disponibili.'); reveal('cart'); return; }
    if (!slotValid) {
      setError(selectedSlot ? 'Questo orario non è più disponibile. Scegline un altro.' : 'Scegli un orario di ritiro.');
      reveal('pickup');
      return;
    }
    if (!validateName(name)) { reveal('name'); return; }
    setBusy(true);
    setError('');
    try {
      const order = await placeOrder({
        lines: cart,
        customerName: name.trim(),
        pickup: mode === 'asap' ? 'asap' : selectedSlot,
        expectedTotalCents: total,
        key: key.current,
        channel: counterMode ? 'counter' : 'web',
        ...(note.trim() ? { customerNote: note.trim() } : {}),
      });
      if (!counterMode) persistPickupName(name.trim(), rememberName);
      onSuccess(order);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Conferma non riuscita.');
    } finally {
      setBusy(false);
    }
  }

  function handleMode(next: PickupMode) {
    setMode(next);
    if (next === 'asap') setSelectedSlot(null);
    setError('');
  }

  if (cart.length === 0) {
    return (
      <section className="checkout-page checkout-empty-state">
        <button type="button" className="text-button checkout-back" onClick={onBack}>
          <ArrowLeft size={18} /> Torna al menù
        </button>
        <div className="checkout-empty-card">
          <ShoppingBag size={40} strokeWidth={1.35} />
          <h1>Il carrello è vuoto</h1>
          <p>Aggiungi qualcosa dal menù per completare l’ordine.</p>
          <button type="button" className="primary" onClick={onBack}>
            Torna al menù
          </button>
        </div>
      </section>
    );
  }

  const summaryBlock = (
    <div className="checkout-summary-card">
      <div className="checkout-summary-head">
        <h2>Riepilogo ordine</h2>
        <span>
          {productCount} {productCount === 1 ? 'prodotto' : 'prodotti'}
        </span>
      </div>
      <div className="checkout-pickup-review">
        <Clock3 size={17} aria-hidden="true" />
        <span><strong>{mode === 'asap' ? 'Appena possibile' : slotValid && selectedSlot ? `Ritiro alle ${formatSlotLabel(selectedSlot)}` : 'Scegli l’orario di ritiro'}</strong><small>{mode === 'asap' ? `Circa ${settings.preparationMinutes} minuti · ${settings.name}` : slotValid && selectedSlot ? formatSlotDayLabel(selectedSlot) : 'Seleziona una fascia disponibile'}</small></span>
        <button type="button" className="text-button" onClick={() => reveal('pickup')}>Cambia</button>
      </div>
      <CartContents
        cart={cart}
        settings={settings}
        onEdit={onEdit}
        onChange={setCart}
        title=""
        showDemoNote={false}
      />
      <div className="checkout-totals">
        <div>
          <span>Subtotale</span>
          <strong>{euro(total)}</strong>
        </div>
        <div>
          <span>Commissioni</span>
          <strong>{euro(0)}</strong>
        </div>
        <div className="checkout-totals-grand">
          <span>Totale</span>
          <strong>{euro(total)}</strong>
        </div>
      </div>
      {error && (
        <p className="error-text checkout-error" role="alert">
          {error}
        </p>
      )}
      <button
        className="primary full checkout-confirm desktop-only"
        type={canConfirm ? 'submit' : 'button'}
        form="checkout-form"
        disabled={busy || !settings.acceptingOrders}
        onClick={canConfirm ? undefined : continueCheckout}
      >
        {canConfirm ? `${actionLabel} · ${euro(total)}` : actionLabel}
      </button>
      <p className="checkout-pay-note desktop-only" role="status">
        <Info size={14} /> {actionHint}
      </p>
    </div>
  );

  return (
    <section className="checkout-page">
      <header className="checkout-topbar">
        <button type="button" className="text-button checkout-back" onClick={onBack}>
          <ArrowLeft size={18} /> Torna al menù
        </button>
        <span className="checkout-direct-badge">
          <CheckCircle2 size={16} /> Ordine diretto al locale
        </span>
      </header>

      <div className="checkout-hero">
        <h1>Completa il tuo ordine</h1>
        <p>Ci siamo quasi! Scegli quando passare a ritirarlo.</p>
      </div>

      <form id="checkout-form" className="checkout-layout" onSubmit={submit}>
        <div className="checkout-main">
          <section className="checkout-section" ref={pickupRef}>
            <h2 className="checkout-section-title">
              <Store size={18} aria-hidden="true" />
              Modalità di ritiro
            </h2>
            <div className="checkout-venue-card selected">
              <span className="checkout-venue-icon">
                <MapPin size={20} />
              </span>
              <span>
                <strong>Ritiro al locale</strong>
                <small>{settings.name}</small>
              </span>
              <CheckCircle2 size={18} className="checkout-venue-check" aria-hidden="true" />
            </div>
            <PickupSelector
              settings={settings}
              orders={orders}
              mode={mode}
              selectedSlot={selectedSlot}
              onMode={handleMode}
              onSlot={(iso) => {
                setSelectedSlot(iso);
                setError('');
              }}
            />
          </section>

          <section className="checkout-section">
            <h2 className="checkout-section-title">
              <UserRound size={18} aria-hidden="true" />
              I tuoi dati
            </h2>
            <label className="field">
              <span className="field-label">Nome per il ritiro</span>
              <input
                ref={nameRef}
                required
                maxLength={50}
                value={name}
                placeholder="Come ti chiamiamo al banco?"
                onChange={(e) => {
                  setName(e.target.value);
                  if (nameError) validateName(e.target.value);
                }}
                onBlur={() => validateName(name)}
                autoComplete="name"
                aria-invalid={Boolean(nameError)}
                aria-describedby={nameError ? 'checkout-name-error' : 'checkout-name-hint'}
              />
            </label>
            {nameError ? (
              <p id="checkout-name-error" className="error-text" role="alert">
                {nameError}
              </p>
            ) : (
              <p id="checkout-name-hint" className="checkout-field-hint">
                Non è necessario registrarsi.
              </p>
            )}
            {!counterMode && (
              <label className="checkout-remember">
                <input
                  type="checkbox"
                  checked={rememberName}
                  onChange={(e) => setRememberName(e.target.checked)}
                />
                <span>Ricorda il nome su questo dispositivo</span>
              </label>
            )}
            <details className="checkout-notes">
              <summary><span>Note per il locale <small>Facoltativo</small></span><ChevronDown size={17} /></summary>
              <label className="field">
              <span className="field-label">Note per il locale (facoltativo)</span>
              <textarea
                maxLength={160}
                value={note}
                placeholder="Allergie, preferenze o indicazioni per il ritiro"
                onChange={(e) => setNote(e.target.value)}
                rows={3}
              />
            </label>
            </details>
          </section>

          <section className="checkout-section">
            <h2 className="checkout-section-title">
              <Wallet size={18} aria-hidden="true" />
              Pagamento
            </h2>
            <div className="payment-option checkout-payment-card">
              <ShoppingBag size={23} />
              <span>
                <strong>Paghi al ritiro</strong>
                <small>Nessun addebito online</small>
              </span>
              <CheckCircle2 size={20} />
            </div>
          </section>

        </div>

        <aside className="checkout-aside" ref={summaryRef} tabIndex={-1} aria-label="Riepilogo del tuo ordine">{summaryBlock}</aside>
      </form>

      <div className="checkout-mobile-bar" role="region" aria-label="Conferma ordine">
        <div>
          <span>Totale ordine</span>
          <strong>{euro(total)}</strong>
        </div>
        <button className="primary" type={canConfirm ? 'submit' : 'button'} form="checkout-form" disabled={busy || !settings.acceptingOrders} onClick={canConfirm ? undefined : continueCheckout}>
          {actionLabel}
        </button>
      </div>
    </section>
  );
}
