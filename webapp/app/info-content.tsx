'use client';

import { Building2, Clock3, ExternalLink, Mail, MapPin, Phone, Store, Wallet, Wheat } from 'lucide-react';
import type { Settings } from '../lib/catalog';
import { businessSettings } from '../lib/business-settings';
const days = ['Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato', 'Domenica'];
export default function InfoContent({ settings }: { settings: Settings }) {
  const config = businessSettings(settings); const identity = config.identity;
  const address = [identity.address, identity.postalCode, identity.city].filter(Boolean).join(', ');
  return <div className="info-content company-info">
    {identity.coverId && <img className="company-info-cover" src={`/api/photos?id=${identity.coverId}`} alt={`Il locale ${settings.name}`} />}
    <div className="info-intro"><span>{identity.logoId ? <img className="business-brand-logo" src={`/api/photos?id=${identity.logoId}`} alt="Logo del locale" /> : <Store size={25} />}</span><div><h3>{settings.name}</h3><p>{settings.tagline}</p></div></div>
    {identity.description && <p>{identity.description}</p>}
    {address && <div className="company-info-row"><MapPin size={20} /><div><strong>Dove ritirare</strong><p>{address}</p><a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`} target="_blank" rel="noreferrer">Indicazioni stradali <ExternalLink size={13} /></a></div></div>}
    {identity.phone && <a className="company-info-row" href={`tel:${identity.phone.replace(/[^+\d]/g, '')}`}><Phone size={20} /><span>Chiama il locale<strong>{identity.phone}</strong></span></a>}
    {identity.email && <a className="company-info-row" href={`mailto:${identity.email}`}><Mail size={20} /><span>{identity.email}</span></a>}
    {identity.website && <a className="company-info-row" href={identity.website} target="_blank" rel="noreferrer"><ExternalLink size={20} /><span>Sito del locale</span></a>}
    {identity.pickupInstructions && <div className="company-info-row"><Store size={20} /><div><strong>Per il ritiro</strong><p>{identity.pickupInstructions}</p></div></div>}
    <details className="info-disclosure" open><summary><Clock3 size={19} /><span><strong>Orari del locale</strong></span></summary><div className="company-opening-hours">{config.schedule.enabled ? <>{config.schedule.week.map((windows, i) => <div key={i}><strong>{days[i]}</strong><span>{windows.length ? windows.map(w => `${w.open}–${w.close}`).join(' · ') : 'Chiuso'}</span></div>)}{config.schedule.exceptions.filter(item => item.date >= new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Rome' })).map(item => <div key={item.date}><strong>{new Date(`${item.date}T12:00:00Z`).toLocaleDateString('it-IT')}</strong><span>{item.windows.length ? item.windows.map(w => `${w.open}–${w.close}`).join(' · ') : 'Chiuso'}{item.label ? ` · ${item.label}` : ''}</span></div>)}</> : <p>{settings.serviceHours.open}–{settings.serviceHours.close}</p>}</div></details>
    <details className="info-disclosure"><summary><Wallet size={19} /><span><strong>Pagamento</strong></span></summary><div><p>{config.payments.payAtPickup ? `Pagamento al ritiro${config.payments.cashAtPickup ? ' in contanti' : ''}${config.payments.cashAtPickup && config.payments.cardAtPickup ? ' o' : ''}${config.payments.cardAtPickup ? ' con il POS del locale' : ''}.` : 'Pagamento al ritiro disattivato.'} Questa demo non incassa pagamenti online.</p></div></details>
    <details className="info-disclosure"><summary><Wheat size={19} /><span><strong>Ingredienti e allergeni</strong></span></summary><div><p>Consulta gli allergeni di ogni prodotto prima di ordinare. Le informazioni della demo devono essere verificate dal locale; per allergie o intolleranze contatta direttamente il personale prima della conferma.</p><p>Togliere un ingrediente non garantisce l’assenza di contaminazioni. Fotografie e nomi dei piatti non certificano la sicurezza per un’allergia.</p></div></details>
    {(identity.legalName || identity.vatNumber) && <div className="company-info-row"><Building2 size={18} /><small>{identity.legalName}{identity.vatNumber && ` · P. IVA ${identity.vatNumber}`}</small></div>}
    <p className="business-footnote">Locale dimostrativo · ordini e importi di prova.</p>
  </div>;
}
