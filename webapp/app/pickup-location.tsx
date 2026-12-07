'use client';
import { MapPin } from 'lucide-react';
import type { Settings } from '../lib/catalog';
import { businessSettings } from '../lib/business-settings';
export default function PickupLocation({ settings }: { settings: Settings }) {
  const identity = businessSettings(settings).identity;
  const address = [identity.address, identity.postalCode, identity.city].filter(Boolean).join(', ');
  if (!identity.address) return <p className="pickup-location"><MapPin size={16} />Ritiro presso {settings.name} · indirizzo da completare dal gestore</p>;
  const destination = encodeURIComponent(`${settings.name}, ${address}`);
  return <div className="pickup-location"><MapPin size={17} /><div><strong>{address}</strong>{identity.pickupInstructions && <p>{identity.pickupInstructions}</p>}<nav aria-label="Indicazioni per il ritiro"><a target="_blank" rel="noreferrer" href={`https://www.google.com/maps/dir/?api=1&destination=${destination}`}>Google Maps ↗</a><a target="_blank" rel="noreferrer" href={`https://maps.apple.com/?daddr=${destination}`}>Apple Maps ↗</a></nav></div></div>;
}
