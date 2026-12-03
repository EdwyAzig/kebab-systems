'use client';
import { BarChart3, BookOpen, Building2, ChefHat, ClipboardList, Clock3, Gift, Search, Settings2, ShoppingBag, Store, TicketPercent, UserRound, Users, Wallet } from 'lucide-react';
import type { Settings } from '../lib/catalog';
import type { Order } from '../lib/domain';
import SubscriptionPanel from './subscription-panel';
import { useDemo } from './workspace-client';
import CompanySettings from './company-settings';
import PaymentSettings from './payment-settings';
import PromotionManager from './promotion-manager';
import CustomerPrograms from './customer-programs';
import BusinessDashboard from './business-dashboard';
import PackingSettings from './packing-settings';

export const managementSections = [
  { id: 'overview', group: 'overview', label: 'Panoramica', shortLabel: 'Oggi', icon: BarChart3, description: 'Il servizio di oggi.' },
  { id: 'menu', group: 'menu', label: 'Il mio menù', shortLabel: 'Menù', icon: BookOpen, description: 'Prodotti, prezzi e disponibilità.' },
  { id: 'promotions', group: 'customers', label: 'Promozioni', shortLabel: 'Offerte', icon: TicketPercent, description: 'Crea e gestisci gli sconti.' },
  { id: 'customers', group: 'customers', label: 'Fedeltà', shortLabel: 'Punti', icon: Gift, description: 'Punti e premi del locale.' },
  { id: 'profiles', group: 'customers', label: 'Profili cliente', shortLabel: 'Profili', icon: UserRound, description: 'Ordini e preferiti dei clienti.' },
  { id: 'referrals', group: 'customers', label: 'Invita un locale', shortLabel: 'Inviti', icon: Store, description: 'Segnalazioni e premi.' },
  { id: 'restaurant', group: 'settings', label: 'Dati del locale', shortLabel: 'Dati', icon: Building2, description: 'Nome, logo e contatti.' },
  { id: 'hours', group: 'settings', label: 'Orari e chiusure', shortLabel: 'Orari', icon: Clock3, description: 'Aperture e chiusure.' },
  { id: 'service', group: 'settings', label: 'Ordini e ritiro', shortLabel: 'Ritiro', icon: ShoppingBag, description: 'Tempi e fasce di ritiro.' },
  { id: 'payments', group: 'settings', label: 'Pagamenti', shortLabel: 'Pagamenti', icon: Wallet, description: 'Collega i servizi di incasso.' },
  { id: 'packing', group: 'settings', label: 'Cucina', shortLabel: 'Cucina', icon: ChefHat, description: 'Preparazione e confezionamento.' },
  { id: 'research', group: 'menu', label: 'Ricerca Torino', shortLabel: 'Ricerca', icon: Search, description: 'Menù e fonti pubbliche.' },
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
  const items = managementSections.filter(item => item.group === group && !['overview', 'menu', 'research'].includes(item.id));
  if (!items.length) return null;
  return <nav className={`management-subnav icon-navigation has-${items.length}`} aria-label={group === 'customers' ? 'Clienti e promozioni' : 'Impostazioni del locale'}>{items.map(item => <button key={item.id} aria-label={item.label} aria-current={section === item.id ? 'page' : undefined} onClick={() => onNavigate(item.id)}><item.icon size={23} aria-hidden="true" /><span className="management-label-full">{item.label}</span><span className="management-label-short">{item.shortLabel}</span></button>)}</nav>;
}

export default function ManagementWorkspace({ section, value, orders, onChange, onNavigate, onOrders }: { section: ManagementSection; value: Settings; orders: Order[]; onChange: (value: Settings) => void; onNavigate: (section: ManagementSection) => void; onOrders: () => void }) {
  const demo = useDemo();
  switch (section) {
    case 'overview': return <BusinessDashboard value={value} orders={orders} onNavigate={onNavigate} onOrders={onOrders} />;
    case 'restaurant': case 'hours': case 'service': return <><CompanySettings section={section === 'restaurant' ? 'identity' : section === 'hours' ? 'hours' : 'orders'} value={value} onChange={onChange} />{!demo && section === 'restaurant' && <SubscriptionPanel/>}</>;
    case 'payments': return <PaymentSettings value={value} onChange={onChange} />;
    case 'promotions': return <PromotionManager value={value} onChange={onChange} />;
    case 'customers': case 'profiles': case 'referrals': return <CustomerPrograms section={section === 'customers' ? 'loyalty' : section} value={value} onChange={onChange} onProfiles={() => onNavigate('profiles')} />;
    case 'packing': return <PackingSettings value={value} onChange={onChange} />;
    default: return null;
  }
}
