'use client';

import { useState } from 'react';
import { CalendarClock, Check, Clock3, Zap } from 'lucide-react';
import type { Settings } from '../lib/catalog';
import type { Order } from '../lib/domain';
import {
  formatSlotDayLabel,
  listAvailableSlots,
  type PickupSlot,
} from '../lib/pickup-slots';

export type PickupMode = 'asap' | 'scheduled';

export default function PickupSelector({
  settings,
  orders,
  mode,
  selectedSlot,
  onMode,
  onSlot,
}: {
  settings: Settings;
  orders: Order[];
  mode: PickupMode;
  selectedSlot: string | null;
  onMode: (mode: PickupMode) => void;
  onSlot: (startIso: string) => void;
}) {
  const slots = listAvailableSlots(settings, orders);
  const dayLabel = slots[0] ? formatSlotDayLabel(slots[0].startIso) : 'Oggi';
  const scheduledEnabled = settings.scheduledPickupEnabled;
  const [showAllSlots, setShowAllSlots] = useState(false);
  const visibleSlots = showAllSlots ? slots : slots.slice(0, 6);

  return (
    <div className="pickup-selector">
      <h3 className="checkout-section-title">
        <Clock3 size={18} aria-hidden="true" />
        Quando vuoi ritirare?
      </h3>
      <div className="pickup-mode-grid" role="radiogroup" aria-label="Modalità di ritiro">
        <button
          type="button"
          role="radio"
          aria-checked={mode === 'asap'}
          className={`pickup-mode-card${mode === 'asap' ? ' selected' : ''}`}
          onClick={() => onMode('asap')}
        >
          <span className="pickup-mode-icon">
            <Zap size={20} />
          </span>
          <span className="pickup-mode-copy">
            <strong>Appena possibile</strong>
            <small>Pronto tra circa {settings.preparationMinutes} minuti</small>
          </span>
          <span className="pickup-mode-check" aria-hidden="true">
            {mode === 'asap' ? <Check size={16} /> : null}
          </span>
        </button>
        {scheduledEnabled && (
          <button
            type="button"
            role="radio"
            aria-checked={mode === 'scheduled'}
            className={`pickup-mode-card${mode === 'scheduled' ? ' selected' : ''}`}
            onClick={() => onMode('scheduled')}
          >
            <span className="pickup-mode-icon">
              <CalendarClock size={20} />
            </span>
            <span className="pickup-mode-copy">
              <strong>Programma il ritiro</strong>
              <small>Scegli l’orario più comodo per te</small>
            </span>
            <span className="pickup-mode-check" aria-hidden="true">
              {mode === 'scheduled' ? <Check size={16} /> : null}
            </span>
          </button>
        )}
      </div>

      {mode === 'scheduled' && scheduledEnabled && (
        <div className="pickup-slot-panel">
          <div className="pickup-slot-heading">
            <strong>Oggi</strong>
            <span>{dayLabel.replace(/^Oggi · /, '')}</span>
          </div>
          {slots.length === 0 ? (
            <p className="pickup-slot-empty">Nessuna fascia disponibile per oggi. Scegli «Appena possibile» oppure riprova più tardi.</p>
          ) : (
            <div className="pickup-slot-grid" role="listbox" aria-label="Orari disponibili">
              {visibleSlots.map((slot) => (
                <SlotButton
                  key={slot.startIso}
                  slot={slot}
                  selected={selectedSlot === slot.startIso}
                  onSelect={() => onSlot(slot.startIso)}
                />
              ))}
            </div>
          )}
          {slots.length > 6 && <button type="button" className="text-button pickup-show-slots" aria-expanded={showAllSlots} onClick={() => setShowAllSlots(value => !value)}>{showAllSlots ? 'Mostra meno orari' : 'Vedi tutti gli orari'}</button>}
          {selectedSlot && slots.some(slot => slot.startIso === selectedSlot) && (
            <div className="pickup-slot-summary" aria-live="polite">
              <span>Ritiro selezionato</span>
              <strong>Oggi alle {slots.find((s) => s.startIso === selectedSlot)?.label ?? ''}</strong>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function SlotButton({
  slot,
  selected,
  onSelect,
}: {
  slot: PickupSlot;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      role="option"
      aria-selected={selected}
      className={`pickup-slot${selected ? ' selected' : ''}`}
      onClick={onSelect}
    >
      {slot.label}
      {selected && <Check size={14} aria-hidden="true" />}
    </button>
  );
}
