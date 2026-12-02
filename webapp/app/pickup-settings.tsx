'use client';
import type { Settings } from '../lib/catalog';
import { businessSettings } from '../lib/business-settings';
import { Section, SettingField, Toggle } from './business-ui';

export default function PickupSettings({ value, onChange }: { value: Settings; onChange: (value: Settings) => void }) {
  const calendar = businessSettings(value).schedule.enabled;
  return <Section title="Ritiro programmato" description="Distribuisci gli arrivi in base alla capacità del banco.">
    <Toggle title="Consenti di scegliere un orario" description="Le fasce rispettano il tempo di preparazione e gli orari del locale." checked={value.scheduledPickupEnabled} onChange={enabled => onChange({ ...value, scheduledPickupEnabled: enabled })} />
    {value.scheduledPickupEnabled && <div className="business-fields"><SettingField label="Durata delle fasce"><select value={value.slotMinutes} onChange={event => onChange({ ...value, slotMinutes: Number(event.target.value) as 10 | 15 })}><option value={10}>10 minuti</option><option value={15}>15 minuti</option></select></SettingField><SettingField label="Ordini per fascia"><input type="number" min={1} max={20} value={value.ordersPerSlot} onChange={event => onChange({ ...value, ordersPerSlot: Number(event.target.value) })} /></SettingField></div>}
    {!calendar && <div className="business-fields"><SettingField label="Inizio servizio"><input type="time" value={value.serviceHours.open} onChange={event => onChange({ ...value, serviceHours: { ...value.serviceHours, open: event.target.value } })} /></SettingField><SettingField label="Fine servizio"><input type="time" value={value.serviceHours.close} onChange={event => onChange({ ...value, serviceHours: { ...value.serviceHours, close: event.target.value } })} /></SettingField></div>}
    {calendar && <p className="business-footnote">Sono in uso gli orari settimanali e le chiusure configurati in Orari e chiusure.</p>}
  </Section>;
}
