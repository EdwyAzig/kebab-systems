'use client';
import { ArrowRight, BarChart3, BookOpen, ClipboardList, Hammer, Search, Settings2, ShoppingBasket, Users } from 'lucide-react';
import type { Settings } from '../lib/catalog';
import type { Order } from '../lib/domain';
import CompanySettings from './company-settings';
import PaymentSettings from './payment-settings';
import PromotionManager from './promotion-manager';
import CustomerPrograms from './customer-programs';
import BusinessDashboard from './business-dashboard';
import PackingSettings from './packing-settings';
import DeferredWork from './deferred-work';

export const managementSections = [
  { id: 'overview', group: 'overview', label: 'Panoramica', description: 'Il servizio di oggi e le prossime cose da fare.' },
  { id: 'menu', group: 'menu', label: 'Il mio menù', description: 'Prodotti, disponibilità e prezzi, in un solo posto.' },
  { id: 'promotions', group: 'customers', label: 'Promozioni', description: 'Un buon motivo per tornare nel tuo locale.' },
  { id: 'customers', group: 'customers', label: 'Fedeltà', description: 'Trasforma gli ordini dei clienti in piccoli premi.' },
  { id: 'profiles', group: 'customers', label: 'Profili cliente', description: 'Ordini e preferiti accompagnano i clienti che ritornano.' },
  { id: 'referrals', group: 'customers', label: 'Invita un locale', description: 'Regole e verifica delle segnalazioni alla piattaforma.' },
  { id: 'restaurant', group: 'settings', label: 'Dati del locale', description: 'La tua identità, ovunque i clienti ti incontrano.' },
  { id: 'hours', group: 'settings', label: 'Orari e chiusure', description: 'La settimana abituale e le eccezioni al calendario.' },
  { id: 'service', group: 'settings', label: 'Ordini e ritiro', description: 'Tempi, fasce e capacità del tuo servizio.' },
  { id: 'payments', group: 'settings', label: 'Pagamenti', description: 'Gestisci il ritiro e valuta i servizi online.' },
  { id: 'packing', group: 'settings', label: 'Cucina', description: 'Scegli come controllare gli ordini prima del ritiro.' },
  { id: 'tools', group: 'settings', label: 'Altri strumenti', description: 'Riferimenti utili e funzioni previste per il locale.' },
  { id: 'operations', group: 'settings', label: 'Controlli operativi', description: 'Le attività da realizzare nella prossima fase.' },
  { id: 'counter', group: 'settings', label: 'Banco rapido', description: 'Il prossimo spazio per lavorare al banco.' },
  { id: 'research', group: 'menu', label: 'Ricerca Torino', description: 'Menù e prodotti osservati nelle fonti pubbliche.' },
] as const;
export type ManagementSection = typeof managementSections[number]['id'];
export const primaryManagementSections = [
  { id: 'overview', label: 'Panoramica', icon: BarChart3, target: 'overview' },
  { id: 'orders', label: 'Ordini', icon: ClipboardList, target: 'overview' },
  { id: 'menu', label: 'Il mio menù', icon: BookOpen, target: 'menu' },
  { id: 'customers', label: 'Clienti e promozioni', icon: Users, target: 'promotions' },
  { id: 'settings', label: 'Impostazioni', icon: Settings2, target: 'restaurant' },
] as const;

export function ManagementNavigation({ section, onNavigate }: { section: ManagementSection; onNavigate: (section: ManagementSection) => void }) {
  const group = managementSections.find(item => item.id === section)?.group;
  const items = managementSections.filter(item => item.group === group && !['overview', 'menu', 'research', 'operations', 'counter'].includes(item.id));
  if (!items.length) return null;
  return <nav className="management-subnav" aria-label={group === 'customers' ? 'Clienti e promozioni' : 'Impostazioni del locale'}><label className="management-section-picker"><span>{group === 'customers' ? 'Clienti e promozioni' : 'Impostazioni'}</span><select aria-label="Sezione gestione" value={['operations', 'counter'].includes(section) ? 'tools' : section} onChange={event => onNavigate(event.target.value as ManagementSection)}>{items.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>{items.map(item => <button key={item.id} aria-current={section === item.id || (item.id === 'tools' && ['operations', 'counter'].includes(section)) ? 'page' : undefined} onClick={() => onNavigate(item.id)}>{item.label}</button>)}</nav>;
}

export default function ManagementWorkspace({ section, value, orders, onChange, onNavigate, onOrders }: { section: ManagementSection; value: Settings; orders: Order[]; onChange: (value: Settings) => void; onNavigate: (section: ManagementSection) => void; onOrders: () => void }) {
  switch (section) {
    case 'overview': return <BusinessDashboard value={value} orders={orders} onNavigate={onNavigate} onOrders={onOrders} />;
    case 'restaurant': case 'hours': case 'service': return <CompanySettings section={section === 'restaurant' ? 'identity' : section === 'hours' ? 'hours' : 'orders'} value={value} onChange={onChange} />;
    case 'payments': return <PaymentSettings value={value} onChange={onChange} />;
    case 'promotions': return <PromotionManager value={value} onChange={onChange} />;
    case 'customers': case 'profiles': case 'referrals': return <CustomerPrograms section={section === 'customers' ? 'loyalty' : section} value={value} onChange={onChange} onProfiles={() => onNavigate('profiles')} />;
    case 'packing': return <PackingSettings value={value} onChange={onChange} />;
    case 'operations': case 'counter': return <div className="business-page"><button className="text-button back-link" onClick={() => onNavigate('tools')}>← Altri strumenti</button><DeferredWork area={section} /></div>;
    case 'tools': return <div className="business-page"><div className="management-tool-grid">{[
      { id: 'operations', title: 'Controlli operativi', icon: Hammer, copy: 'Ingredienti esauriti, modalità pienone e disponibilità centralizzata.', todo: true },
      { id: 'counter', title: 'Banco rapido', icon: ShoppingBasket, copy: 'Ordini del personale, cassa e invio rapido in cucina.', todo: true },
      { id: 'research', title: 'Ricerca Torino', icon: Search, copy: 'Consulta menù, prodotti e fonti usati per il catalogo dimostrativo.', todo: false },
    ].map(item => <button className="management-tool" key={item.id} onClick={() => onNavigate(item.id as ManagementSection)}><item.icon size={24} /><span><strong>{item.title}</strong><small>{item.copy}</small></span>{item.todo ? <span className="business-tag">Da fare</span> : <ArrowRight size={18} />}</button>)}</div></div>;
    default: return null;
  }
}
