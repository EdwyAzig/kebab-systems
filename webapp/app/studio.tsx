'use client';
import {useDemoEntrance} from './demo-entrance';
import { apiUrl, demoRequestHeaders, setDemoWorkspaceId as rememberDemoWorkspace } from './api-url';
import { WorkspaceProvider, useWorkspacePhoto } from './workspace-client';
import dynamic from 'next/dynamic';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { ShoppingBag, Plus, Minus, Search, Clock3, MapPin, ChefHat, Check, X, SlidersHorizontal, Utensils, Pizza, Sandwich, Beef, Leaf, CupSoda, CakeSlice, Salad, Flame, Store, LayoutGrid, ClipboardList, Settings2, BookOpen, ExternalLink, Info, ChevronDown, RefreshCw, CheckCircle2, AlertCircle, ImageIcon, Wheat, Heart, Save, Eye } from 'lucide-react';
import { allergens, allergenName, categories, products, catalogProducts, defaultSettings, configuredProduct, euro } from '../lib/catalog';
import type { AllergenId, Settings, ProductOverride } from '../lib/catalog';
import { priceLine, validateSettings } from '../lib/domain';
import type { CartLine, Order, OrderStatus } from '../lib/domain';
import { photo, photoAssets, photoPosition } from '../lib/photos';
import ProductFlow from './product-flow';
import CustomerMenu from './customer-menu';
import AppModal from './ui/modal';
import InfoContent from './info-content';
import FoodIcon from './ui/food-icon';
import { applyMenuEdit } from '../lib/menu-editing';
import ProductBoard from './product-preview';
import CartContents from './cart-contents';
import CheckoutPage from './checkout-page';
import CustomerOrders from './customer-orders';
import OrderTrackingPage from './order-tracking';
import OrderTrackingWidget from './order-tracking-widget';
import { mergeConfirmedOrder, selectTrackingOrder } from '../lib/customer-order-state';
import ReorderDialog from './reorder-dialog';
import CollectionDialog from './collection-dialog';
import { pickupLabel } from '../lib/order-display';
import type { TransitionOptions } from '../lib/order-transition';
import PickupSettings from './pickup-settings';
import ManagementWorkspace, { managementSections, primaryManagementSections, ManagementNavigation } from './management-workspace';
import type { ManagementSection } from './management-workspace';
import './workspace-access.css';
import './pilot-ux.css';
import DemoTools, { type DemoDestination } from './demo-tools';
import DemoInvitation from './demo-invitation';
import type { AccountSection } from './customer-account';
import ReferralPrompt from './referral-prompt';
import { businessSettings } from '../lib/business-settings';
import { serviceOpen } from '../lib/service-calendar';
import { accessibleAccent } from '../lib/brand';
import { planReorder } from '../lib/reorder';
import { loadCart, saveCart, clearCartStorage } from '../lib/cart-storage';
import { Smartphone, TicketCheck, Wallet, Trash2, Sparkles, UserRound } from 'lucide-react';

const KitchenBoard = dynamic(() => import('./kitchen-board'));
const VenueControls = dynamic(() => import('./venue-controls'));
const KitchenAccess = dynamic(() => import('./kitchen-access'));
const Research = dynamic(() => import('./market-research'));
const ProductEditor = dynamic(() => import('./product-editor'));
const MenuManager = dynamic(() => import('./menu-manager'));
const CustomerAccount = dynamic(() => import('./customer-account'));
const kitchenPollMs = 1800;
const customerPollMs = 7000;

type View = 'customer' | 'kitchen' | 'manage';
type ManageTab = ManagementSection;
type ConfiguredProduct = NonNullable<ReturnType<typeof configuredProduct>>;
const time = (value: string) => new Date(value).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Rome' });
const statusLabels: Record<OrderStatus, string> = { received: 'Ricevuto', preparing: 'In preparazione', ready: 'Pronto al ritiro', collected: 'Consegnato', rejected: 'Rifiutato' };
const categoryIcons = { wrap: Sandwich, pizza: Pizza, sandwich: Sandwich, burger: Beef, fries: Utensils, leaf: Leaf, plate: Utensils, salad: Salad, cake: CakeSlice, drink: CupSoda };
function CategoryIcon({ id, size = 22 }: { id: string; size?: number }) {
  return <FoodIcon id={id} size={size} />;
}
function Logo({ compact = false, name = 'Istanbul Kebab', logoId = '', onClick }: { compact?: boolean; name?: string; logoId?: string; onClick?: () => void }) {
  const localPhoto = useWorkspacePhoto();
  const className = `brand ${compact ? 'compact' : ''}`;
  const content = <>{logoId ? <img className="business-brand-logo" src={localPhoto(logoId)} alt={`Logo ${name}`} /> : <svg aria-hidden="true" viewBox="0 0 42 58"><g fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21 3v51M12 5H30M7 13Q21 7 35 13L32 21Q21 26 10 21zM12 29Q21 34 30 29L27 37Q21 40 15 37zM17 44h8"/><path d="M4 15q17 7 34 0"/></g></svg>}<span>{name === 'Istanbul Kebab' ? <>Istanbul<strong>Kebab</strong></> : <strong className="custom-brand">{name}</strong>}</span></>;
  return onClick ? <button type="button" className={className} onClick={onClick} aria-label="Vai al menu">{content}</button> : <div className={className}>{content}</div>;
}
function FoodPhoto({ id, name, className = '' }: { id: string; name: string; className?: string }) {
  const src = photo(id);
  return src ? <img className={`food-photo ${className}`} src={src} alt={`${name} — foto illustrativa di categoria`} style={{ objectPosition: photoPosition(id) }} loading="lazy" /> : <div className={`photo-placeholder ${className}`}><Utensils size={35} strokeWidth={1.2} /><span>La foto del tuo prodotto</span></div>;
}
function Modal({ title, onClose, children, wide = false }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const Icon = /ordine|ordini/i.test(title) ? ShoppingBag : /immagini/i.test(title) ? ImageIcon : /trasparente/i.test(title) ? Wheat : Info;
  return <AppModal title={title} onClose={onClose} wide={wide} icon={Icon}>{children}</AppModal>;
}
class StudioApiError extends Error {
  readonly status: number;
  constructor(message: string, status: number) { super(message); this.status = status; }
}
type StudioResult = { error?: string; settings: Settings; orders: Order[]; slotOccupancy?: Pick<Order, 'status' | 'pickup'>[]; order: Order; demoWorkspaceId?: string; unchanged: false; revision: string; catalogRevision: string };
type StudioPollResult = Omit<StudioResult, 'settings'> & { settings?: Settings };
async function api(action?: string, data?: Record<string, unknown>, kitchenOnly?: boolean): Promise<StudioResult>;
async function api(action: undefined, data: Record<string, unknown>, kitchenOnly: boolean, revisions: { etag: string; catalog: string }): Promise<StudioPollResult | { unchanged: true; revision: string; catalogRevision: string }>;
async function api(action?: string, data: Record<string, unknown> = {}, kitchenOnly = false, revisions?: { etag: string; catalog: string }): Promise<StudioPollResult | { unchanged: true; revision: string; catalogRevision: string }> {
  const signal = AbortSignal.timeout(action ? 12_000 : 4_000);
  const url = apiUrl('studio', kitchenOnly ? { area: 'kitchen' } : {});
  const headers = new Headers();
  if (revisions?.etag) headers.set('If-None-Match', revisions.etag);
  if (revisions?.catalog) headers.set('X-Rebites-Catalog-Revision', revisions.catalog);
  const response = await fetch(url, action ? { signal, method: 'POST', headers: { 'Content-Type': 'application/json', ...demoRequestHeaders() }, body: JSON.stringify({ action, ...data }) } : { signal, cache: 'no-store', headers });
  const revision = response.headers.get('etag') ?? '';
  const catalogRevision = response.headers.get('x-rebites-catalog-revision') ?? '';
  if (response.status === 304) return { unchanged: true as const, revision, catalogRevision };
  const result = await response.json() as { error?: string; settings: Settings; orders: Order[]; slotOccupancy?: Pick<Order, 'status' | 'pickup'>[]; order: Order; demoWorkspaceId?: string };
  if (!response.ok) throw new StudioApiError(result.error ?? 'Operazione non riuscita.', response.status);
  return { ...result, unchanged: false as const, revision, catalogRevision };
}
function chime() {
  const context = new AudioContext();
  const gain = context.createGain(); gain.connect(context.destination); gain.gain.setValueAtTime(0.05, context.currentTime);
  for (const [offset, frequency] of [[0, 660], [0.17, 880]]) { const oscillator = context.createOscillator(); oscillator.frequency.value = frequency; oscillator.connect(gain); oscillator.start(context.currentTime + offset); oscillator.stop(context.currentTime + offset + 0.15); }
  setTimeout(() => void context.close(), 650);
}

const subscribeHydration = () => () => {};
export default function Studio({ mode = 'demo', initialView = 'customer', canManage = true, kitchenOnly = false, initialSettings, venueSlug }: { mode?: 'demo' | 'live'; initialView?: View; canManage?: boolean; kitchenOnly?: boolean; initialSettings?: Settings; venueSlug?: string }) {
  const revealDemo=useDemoEntrance();
  const publicMenu = mode === 'live' && initialView === 'customer' && Boolean(initialSettings);
  const hydrated = useSyncExternalStore(subscribeHydration, () => true, () => publicMenu);
  useEffect(() => { const url = new URL(location.href); const invite = url.searchParams.get('invito'); if (invite && /^[a-f0-9]{64}$/.test(invite)) sessionStorage.setItem('kebab-merchant-invite', invite); if (mode === 'demo' && url.searchParams.get('area') === 'collabora') { setView('customer'); setShowAccount(true); setAccountSection('invites'); } const section = url.searchParams.get('section'); if (canManage && section && managementSections.some(s => s.id === section)) { setManageTab(section as ManageTab); setView('manage'); } const id = url.searchParams.get('ordine'); if (id) { setTracking(id); setShowOrders(false); } }, []);
  const [view, setView] = useState<View>(initialView);
  const [demoWorkspaceId, setDemoWorkspaceId] = useState(''); const demoWorkspaceRef = useRef('');
  const [counterMode, setCounterMode] = useState(false);
  const [manageTab, setManageTab] = useState<ManageTab>('overview');
  const [showAccount, setShowAccount] = useState(false);
  const [accountVisit,setAccountVisit]=useState(0);
  const [accountSection, setAccountSection] = useState<AccountSection>('overview');
  const [settings, setSettings] = useState<Settings>(() => initialSettings ?? defaultSettings());
  const [draft, setDraft] = useState<Settings>(() => initialSettings ?? defaultSettings());
  const [dirty, setDirty] = useState(false); const dirtyRef = useRef(false); const draftRef = useRef(draft); draftRef.current = draft;
  const [saveError, setSaveError] = useState('');
  const [storedDraft, setStoredDraft] = useState<Settings | null>(null);
  const draftKey = `rebites-menu-draft:${mode}:${venueSlug ?? demoWorkspaceId}`;
  useEffect(() => { if (mode === 'demo' && !demoWorkspaceId) return; try { const saved = localStorage.getItem(draftKey); setStoredDraft(saved ? validateSettings(JSON.parse(saved)) : null); } catch { setStoredDraft(null); } }, [draftKey, mode, demoWorkspaceId]);
  function saveLocalDraft() { try { localStorage.setItem(draftKey, JSON.stringify(draftRef.current)); setStoredDraft(draftRef.current); showToast('Bozza salvata su questo dispositivo. Il menù pubblico è invariato.'); } catch { setSaveError('Bozza non salvata: memoria del dispositivo non disponibile.'); } }
  async function changeStock(id: string, soldOut: boolean) { if (!lockOrders([id])) return; try { const result = await api('stock', { productId: id, soldOut }); setSettings(result.settings); setDraft(previous => ({ ...previous, products: { ...previous.products, [id]: { ...previous.products[id], soldOutOn: result.settings.products[id].soldOutOn } } })); showToast(soldOut ? 'Esaurito per oggi. Tornerà disponibile domani.' : 'Prodotto di nuovo disponibile.'); } catch (e) { showToast(e instanceof Error ? e.message : 'Disponibilità non aggiornata.'); } finally { unlockOrders([id]); } }
  const [orders, setOrders] = useState<Order[]>([]);
  const confirmedOrderRef = useRef<Order | null>(null);
  const [confirmedOrderId, setConfirmedOrderId] = useState<string | null>(null);
  const refreshSequence = useRef(0), appliedRefresh = useRef(0);
  const pollInFlight = useRef(false);
  const lastRevision = useRef({ etag: '', catalog: '' });
  const [networkDown, setNetworkDown] = useState(false);
  const [ticketErrors, setTicketErrors] = useState<Record<string, string>>({});
  const [slotOccupancy, setSlotOccupancy] = useState<Pick<Order, 'status' | 'pickup'>[]>([]);
  const [loading, setLoading] = useState(!publicMenu); const [error, setError] = useState(''); const [toast, setToast] = useState<{ id: number; text: string; kind: 'notice' | 'cart' } | null>(null);
  const toastSequence = useRef(0);
  const storefront = useRef<HTMLDivElement>(null);
  function showToast(text: string, kind: 'notice' | 'cart' = 'notice') { setToast({ id: ++toastSequence.current, text, kind }); }
  const [busy, setBusy] = useState(false);
  const savingRef = useRef(new Set<string>());
  const [savingIds, setSavingIds] = useState<Set<string>>(new Set());
  const [collecting, setCollecting] = useState<Order | null>(null);
  function lockOrders(ids: string[]) { if (ids.some(id => savingRef.current.has(id))) return false; ids.forEach(id => savingRef.current.add(id)); setSavingIds(new Set(savingRef.current)); return true; }
  function unlockOrders(ids: string[]) { ids.forEach(id => savingRef.current.delete(id)); setSavingIds(new Set(savingRef.current)); } const [lastSync, setLastSync] = useState('');
  const [category, setCategory] = useState('all'); const [query, setQuery] = useState('');
  const [cart, setCart] = useState<CartLine[]>([]); const cartLoaded = useRef(false); const [cartOpen, setCartOpen] = useState(false);
  const [selected, setSelected] = useState<string | null>(null); const [editLine, setEditLine] = useState<number | null>(null);
  const [readySound, setReadySound] = useState(false);
  const knownStatuses = useRef<Map<string, OrderStatus>>(new Map());
  const heardReady = useRef<Set<string>>(new Set());
  const [ordersTab, setOrdersTab] = useState<'active' | 'history'>('active');
  const [reordering, setReordering] = useState<Order | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [returnToCheckout, setReturnToCheckout] = useState(false);
  const [freshlyConfirmed, setFreshlyConfirmed] = useState(false);
  const [tracking, setTracking] = useState<string | null>(null); const [showOrders, setShowOrders] = useState(false);
  const [info, setInfo] = useState<'about' | 'credits' | null>(null);
  const [newProduct, setNewProduct] = useState<{ id: string; categoryId: string; name: string } | null>(null);
  const [editingProduct, setEditingProduct] = useState<string | null>(null);
  const [editorTab, setEditorTab] = useState<'product' | 'photos'>('product');
  const [sound, setSound] = useState(false); const soundRef = useRef(false); const seenIncoming = useRef<Set<string> | null>(null);
  const [kitchenFilter, setKitchenFilter] = useState('active'); const [rejecting, setRejecting] = useState<Order | null>(null); const [reason, setReason] = useState('');
  const refresh = useCallback(async () => {
    if (pollInFlight.current || !navigator.onLine) return;
    pollInFlight.current = true;
    const requestId = ++refreshSequence.current;
    try {
      const result = await api(undefined, {}, kitchenOnly, lastRevision.current);
      if (requestId < appliedRefresh.current || !navigator.onLine) return;
      appliedRefresh.current = requestId;
      lastRevision.current = { etag: result.revision, catalog: result.catalogRevision };
      if (result.unchanged) { setError(''); setLastSync(new Date().toISOString()); return; }
      if (result.demoWorkspaceId) rememberDemoWorkspace(result.demoWorkspaceId);
      if (mode === 'demo' && result.demoWorkspaceId && result.settings) {
        if (demoWorkspaceRef.current && demoWorkspaceRef.current !== result.demoWorkspaceId) {
          confirmedOrderRef.current = null; setConfirmedOrderId(null);
          dirtyRef.current = false; setDirty(false); setDraft(result.settings); setCart([]); clearCartStorage(); setTracking(null); setShowOrders(false); setCartOpen(false); setSelected(null); setEditingProduct(null); setReordering(null); setSaveError(''); showToast('Demo pronta per una nuova presentazione.');
          seenIncoming.current = null; knownStatuses.current.clear(); heardReady.current.clear();
        }
        demoWorkspaceRef.current = result.demoWorkspaceId; setDemoWorkspaceId(result.demoWorkspaceId);
      }
      if (result.settings) { setSettings(result.settings); if (!dirtyRef.current) setDraft(result.settings); }
      const synchronizedOrders = mergeConfirmedOrder(result.orders, confirmedOrderRef.current);
      if (confirmedOrderRef.current) confirmedOrderRef.current = synchronizedOrders.find(order => order.id === confirmedOrderRef.current!.id) ?? null;
      setOrders(synchronizedOrders); setSlotOccupancy(result.slotOccupancy ?? result.orders); setError(''); setLastSync(new Date().toISOString());
      if (seenIncoming.current && result.orders.some(order => order.status === 'received' && !seenIncoming.current!.has(order.id)) && soundRef.current) { try { chime(); } catch { /* The visual badge remains available. */ } }
      seenIncoming.current = new Set(result.orders.map(order => order.id));
    } catch (e) {
      if (requestId < appliedRefresh.current) return;
      if (e instanceof StudioApiError && [401, 403, 404].includes(e.status)) { setOrders([]); setRejecting(null); setCollecting(null); lastRevision.current = { etag: '', catalog: '' }; }
      setError(e instanceof Error ? e.message : 'Connessione interrotta.');
    }
    finally { pollInFlight.current = false; if (requestId >= appliedRefresh.current) setLoading(false); }
  }, [kitchenOnly, mode]);
  useEffect(()=>{if(mode==='demo'&&!loading)revealDemo();},[mode,loading,revealDemo]);
  useEffect(() => {
    const disconnected = () => { setNetworkDown(true); setError('Connessione assente. I dati mostrati potrebbero non essere aggiornati.'); };
    const reconnect = () => { setNetworkDown(false); if (navigator.onLine) void refresh(); };
    const foreground = () => { if (!document.hidden) reconnect(); };
    const timer = setInterval(() => { if (!document.hidden) void refresh(); }, view === 'kitchen' ? kitchenPollMs : customerPollMs);
    window.addEventListener('offline', disconnected);
    window.addEventListener('online', reconnect);
    document.addEventListener('visibilitychange', foreground);
    if (navigator.onLine) void refresh(); else disconnected();
    return () => { clearInterval(timer); window.removeEventListener('offline', disconnected); window.removeEventListener('online', reconnect); document.removeEventListener('visibilitychange', foreground); };
  }, [refresh, view]);
  useEffect(() => { if (!toast) return; const timer = setTimeout(() => setToast(current => current?.id === toast.id ? null : current), 4200); return () => clearTimeout(timer); }, [toast]);
  useEffect(() => {
    if (toast?.kind !== 'cart' || !storefront.current) return;
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (preference.matches) return;
    const actions = storefront.current.querySelectorAll<HTMLButtonElement>('[data-cart-action]');
    const visibleAction = Array.from(actions).reverse().find(button => !button.disabled && button.getClientRects().length > 0);
    const cue = visibleAction?.querySelector('.cart-add-cue');
    if (!cue) return;

    const animation = cue.animate([
      { opacity: 0, transform: 'scale(.96)' },
      { opacity: 1, transform: 'scale(1)', offset: .24 },
      { opacity: 0, transform: 'scale(1.04)' },
    ], { duration: 280, easing: getComputedStyle(cue).getPropertyValue('--ease').trim() || 'ease-out' });
    const cancelCue = () => animation.cancel();
    preference.addEventListener('change', cancelCue, { once: true });
    return () => {
      cancelCue();
      preference.removeEventListener('change', cancelCue);
    };
  }, [toast]);
  useEffect(() => { setCart(loadCart()); cartLoaded.current = true; }, []);
  useEffect(() => { if (cartLoaded.current) saveCart(cart); }, [cart]);
  useEffect(() => { try { const enabled = localStorage.getItem('rebites-kitchen-sound') === '1'; setSound(enabled); soundRef.current = enabled; } catch {} }, []);
  function toggleKitchenSound(test = false) { const enabled = test || !soundRef.current; setSound(enabled); soundRef.current = enabled; try { localStorage.setItem('rebites-kitchen-sound', enabled ? '1' : '0'); if (enabled) chime(); } catch { showToast('Suono non disponibile: usa gli avvisi visivi.'); } }
  useEffect(() => {
    try { setReadySound(localStorage.getItem('kebab-studio-ready-sound') === '1'); heardReady.current = new Set(JSON.parse(sessionStorage.getItem('kebab-studio-ready-heard') ?? '[]')); } catch { /* Device storage is optional. */ }
  }, []);
  useEffect(() => {
    for (const order of orders) {
      if (order.status === 'ready' && knownStatuses.current.has(order.id) && knownStatuses.current.get(order.id) !== 'ready' && !heardReady.current.has(order.id) && readySound) {
        heardReady.current.add(order.id);
        try { chime(); sessionStorage.setItem('kebab-studio-ready-heard', JSON.stringify([...heardReady.current])); } catch { /* The visible ready state remains available. */ }
      }
    }
    knownStatuses.current = new Map(orders.map(order => [order.id, order.status]));
  }, [orders, readySound]);
  function toggleReadySound() { const enabled = !readySound; setReadySound(enabled); try { localStorage.setItem('kebab-studio-ready-sound', enabled ? '1' : '0'); if (enabled) chime(); } catch { /* Visual notification remains available. */ } }
  useEffect(() => {
    if (!dirty) return;
    const protect = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', protect);
    return () => window.removeEventListener('beforeunload', protect);
  }, [dirty]);
  useEffect(() => { if (view !== 'customer') window.scrollTo({ top: 0 }); }, [view, manageTab]);
  function changeDraft(next: Settings) { const changed = JSON.stringify(next) !== JSON.stringify(settings); dirtyRef.current = changed; setDirty(changed); setDraft(next); setSaveError(''); }
  function saveProductDraft(next: Settings) { changeDraft(next); try { localStorage.setItem(draftKey, JSON.stringify(next)); setStoredDraft(next); showToast('Bozza salvata su questo dispositivo. Pubblica quando è pronta.'); } catch { setSaveError('Bozza in memoria: usa Salva bozza prima di uscire.'); } }
  function discardDraft() { try { localStorage.removeItem(draftKey); } catch {} setStoredDraft(null); dirtyRef.current = false; setDirty(false); setDraft(settings); setSaveError(''); }
  function navigateManagement(next: ManagementSection) { setView('manage'); setManageTab(next); }
  function openAccount(next:AccountSection){setAccountSection(next);setAccountVisit(n=>n+1);setShowAccount(true);}
  function navigateDemo(target: DemoDestination) {
    setCartOpen(false); setTracking(null); setShowOrders(false); setShowAccount(false);
    if (target === 'kitchen') setView('kitchen');
    else if (target === 'company') navigateManagement('restaurant');
    else { setView('customer'); if (target === 'collaboration') { openAccount('invites'); } }
  }
  async function save() {
    const submitted = draft;
    setBusy(true); setSaveError('');
    try {
      await api('settings', { settings: submitted });
      const result = await api();
      if (result.unchanged) throw new Error('Menù non ricaricato. Riprova.');
      setSettings(result.settings);
      if (draftRef.current === submitted) { dirtyRef.current = false; setDirty(false); setDraft(result.settings); }
      try { localStorage.removeItem(draftKey); } catch {} setStoredDraft(null);
      showToast('Modifiche pubblicate sul menù.');
    } catch (e) { setSaveError(e instanceof Error ? e.message : 'Salvataggio non riuscito. Riprova.'); }
    finally { setBusy(false); }
  }
  async function changeStatus(order: Order, status: OrderStatus, rejectionReason?: string, options: TransitionOptions = {}) {
    if (await updateKitchen('status', order, { status, rejectionReason, ...options })) {
      setRejecting(null); setCollecting(null); showToast(status === 'ready' ? `L’ordine ${pickupLabel(order)} è pronto al ritiro.` : 'Ordine aggiornato.');
    }
  }
  const pricedCart = cart.map((line) => { try { return priceLine(settings, line); } catch { return null; } });
  const cartTotal = pricedCart.reduce((sum, line) => sum + (line?.totalCents ?? 0), 0);
  const cartCount = cart.reduce((sum, line) => sum + line.quantity, 0);
  const activeProducts = catalogProducts(settings).map((p) => configuredProduct(settings, p.id)!).filter((p) => p.available);
  const activeOrderCount = orders.filter((o) => !['collected', 'rejected'].includes(o.status)).length;
  const currentOrder = orders.find((o) => o.id === tracking);
  const activeCategories = categories.filter((c) => settings.enabledCategories.includes(c.id) && activeProducts.some((p) => p.categoryId === c.id));
  function openProduct(id: string, index: number | null = null) { setReturnToCheckout(cartOpen); setEditLine(index); setSelected(id); setCartOpen(false); }
  function addLine(line: CartLine) {
    setCart((old) => editLine === null ? [...old, line] : old.map((p, i) => i === editLine ? line : p));
    setSelected(null);
    if (returnToCheckout) setCartOpen(true);
    if (editLine === null) showToast('Aggiunto al carrello.', returnToCheckout ? 'notice' : 'cart');
    else showToast('Prodotto aggiornato.');
  }

  async function confirmCustomerOrder(order: Order) {
    appliedRefresh.current = ++refreshSequence.current;
    confirmedOrderRef.current = order; setConfirmedOrderId(order.id);
    setOrders(previous => mergeConfirmedOrder(previous, order));
    setCart([]); clearCartStorage(); setCartOpen(false); setTracking(order.id);
    setShowOrders(false); setFreshlyConfirmed(true); setCounterMode(false);
    if (kitchenOnly) { setTracking(null); setView('kitchen'); showToast('Ordine al banco ricevuto.'); }
    await refresh();
  }
  function browseMenu() { setShowAccount(false); setCartOpen(false); setTracking(null); setShowOrders(false); setFreshlyConfirmed(false); }
  async function updateKitchen(action: string, order: Order, values: Record<string, unknown>) {
    if (networkDown || !lockOrders([order.id])) return false;
    setTicketErrors(previous => ({ ...previous, [order.id]: '' }));
    try {
      const result = await api(action, { id: order.id, version: order.version, ...values }, kitchenOnly);
      appliedRefresh.current = ++refreshSequence.current;
      if (!result.unchanged && result.order) {
        const updated = result.order;
        setOrders(previous => action === 'verify-customer-age'
          ? previous.map(item => item.id === updated.id ? { ...item, customerAgeVerifiedAt: updated.customerAgeVerifiedAt } : item)
          : mergeConfirmedOrder(previous, updated));
      }
      return true;
    } catch (error) {
      const message = error instanceof Error && !['TimeoutError', 'TypeError'].includes(error.name) ? error.message : 'Esito non confermato. Controlla la comanda aggiornata prima di riprovare.';
      setTicketErrors(previous => ({ ...previous, [order.id]: message }));
      if (action === 'status') showToast(message);
      return false;
    } finally { unlockOrders([order.id]); void refresh(); }
  }
  async function prepareBatch(members: { orderId: string; lineIndex: number }[]) {
    const ids = [...new Set(members.map(member => member.orderId))];
    if (!lockOrders(ids)) return;
    let updated = 0;
    try {
      const byOrder = new Map<string, number[]>();
      for (const member of members) byOrder.set(member.orderId, [...(byOrder.get(member.orderId) ?? []), member.lineIndex]);
      for (const [id, indexes] of byOrder) {
        const result = await api(undefined, {}, kitchenOnly);
        const current = !result.unchanged && result.orders.find(order => order.id === id);
        if (!current || current.status !== 'preparing') throw new Error('Una comanda ha cambiato stato. Controlla la coda aggiornata.');
        const prepDone = [...new Set([...(current.prepDone ?? []), ...indexes])];
        if (prepDone.length !== (current.prepDone?.length ?? 0)) {
          await api('prep', { id, version: current.version, prepDone }, kitchenOnly); updated++;
        }
      }
      showToast('Righe preparate. Completa il confezionamento nelle singole comande.');
    } catch (error) { showToast((updated ? updated + ' comande aggiornate. ' : '') + (error instanceof Error ? error.message : 'Aggiornamento non riuscito. Riprova dalla coda.')); }
    finally { await refresh(); unlockOrders(ids); }
  }
  const widgetOrder = selectTrackingOrder(orders, confirmedOrderId);
  async function leaveWorkspace() {
    const response = await fetch('/api/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'logout' }) });
    if (response.ok) location.assign('/accedi'); else showToast('Uscita non riuscita. Riprova.');
  }
  const business = businessSettings(settings);
  const draftBusiness = businessSettings(draft);
  const section = managementSections.find(item => item.id === manageTab);
  const shopOpen = settings.acceptingOrders && (!business.schedule.enabled || serviceOpen(settings));
  if (!hydrated) return <main className="workspace-welcome"><h1>{initialSettings?.name ?? 'Il tuo locale'}</h1><p>{mode === 'demo' ? 'Caricamento della demo…' : 'Caricamento…'}</p></main>;
  return <WorkspaceProvider mode={mode} venue={venueSlug}><div style={{ '--brand': business.identity.accent, '--orange': accessibleAccent(business.identity.accent), '--orange-hover': accessibleAccent(business.identity.accent) } as CSSProperties} className={`studio-shell${view === 'customer' ? ' is-customer' : ''}${view === 'kitchen' && fullscreen ? ' kds-fullscreen' : ''}${dirty ? ' has-management-draft' : ''}`}>

    {mode === 'demo' ? <><div className="studio-bar"><div className="studio-bar-inner"><DemoTools workspaceId={demoWorkspaceId} onNavigate={navigateDemo} onReset={() => { discardDraft(); setView('customer'); setShowAccount(false); setCartOpen(false); void refresh(); }} /><nav aria-label="Viste della demo">{([['customer', 'Cliente', Eye], ['kitchen', 'Cucina', ChefHat], ['manage', 'Gestione', Settings2]] as const).map(([id, label, Icon]) => <button key={id} className={view === id ? 'selected' : ''} onClick={() => setView(id)}><Icon size={15} />{label}{id === 'kitchen' && activeOrderCount > 0 && <span className="nav-count">{activeOrderCount}</span>}</button>)}</nav><span className="demo-desktop">Locale dimostrativo · nessun pagamento reale</span></div></div><DemoInvitation /></> : canManage ? <header className="workspace-live-bar"><strong>{settings.name}</strong><nav aria-label="Viste del locale"><button aria-current={view === 'manage' ? 'page' : undefined} onClick={() => setView('manage')}><Settings2 size={20} />Gestione</button><button aria-current={view === 'kitchen' ? 'page' : undefined} onClick={() => setView('kitchen')}><ChefHat size={20} />Cucina</button>{venueSlug && <VenueControls slug={venueSlug}/>}<KitchenAccess /><a href={apiUrl('exports')} className="secondary">Esporta ordini</a></nav></header> : kitchenOnly ? <header className="workspace-live-bar"><strong>{settings.name}</strong><button className="secondary" onClick={() => void leaveWorkspace()}>Esci</button></header> : null}
    {error && <div className="connection-banner" role="alert"><AlertCircle size={18} />{error}<button onClick={() => void refresh()}>Riprova</button></div>}
    {view === 'customer' ? <div ref={storefront} className={`customer-storefront${cart.length ? ' has-cart' : ''}${widgetOrder ? ' has-tracking' : ''}`}>
      <header className="shop-header"><div className="shop-header-inner"><div className="customer-identity"><Logo name={settings.name} logoId={business.identity.logoId} onClick={browseMenu} /><div className="customer-header-status" aria-label="Stato del servizio"><span className={`open-state ${!shopOpen ? 'paused' : ''}`}><i />{shopOpen ? 'Ordini aperti' : settings.acceptingOrders ? 'Locale chiuso' : 'Ordini in pausa'}</span><span><Clock3 size={14} /> Preparazione {settings.preparationMinutes} min</span></div></div><div className="customer-header-actions"><nav aria-label="Navigazione locale"><button className={!showAccount && !cartOpen && !tracking && !showOrders ? 'active' : ''} onClick={browseMenu} aria-label="Il menu"><Utensils className="customer-mobile-nav-icon" size={20} /><span>Il menu</span></button><button className={(showOrders || Boolean(tracking)) && !cartOpen ? 'active' : ''} onClick={() => { setShowAccount(false); setCartOpen(false); setTracking(null); setShowOrders(true); }} aria-label="I miei ordini"><ClipboardList className="customer-mobile-nav-icon" size={20} /><span>I miei ordini</span>{orders.length > 0 && <span className="little-count" key={orders.length}>{orders.length}</span>}</button>{business.accounts.enabled && <button className={showAccount ? 'active' : ''} onClick={() => { openAccount('overview'); setCartOpen(false); setTracking(null); setShowOrders(false); }} aria-label="Il mio profilo"><UserRound className="customer-mobile-nav-icon" size={20} /><span>Profilo</span></button>}<button onClick={() => setInfo('about')} aria-label="Informazioni sul locale"><Info className="customer-mobile-nav-icon" size={20} /><span>Il locale</span></button></nav><button data-cart-action className={`bag-button${cartOpen ? ' active' : ''}`} onClick={() => setCartOpen(true)} aria-label={`Apri carrello, ${cartCount} prodotti`}><ShoppingBag size={21} /><span>Il tuo ordine</span><b key={cartCount}>{cartCount}</b><i className="cart-add-cue" aria-hidden="true" /></button></div></div></header>
      <div className="customer-service-status" aria-label="Stato del servizio">
        <span className={`open-state ${!shopOpen ? 'paused' : ''}`}><i />{shopOpen ? 'Ordini aperti' : settings.acceptingOrders ? 'Locale chiuso' : 'Ordini in pausa'}</span>
        <span><Clock3 size={14} /> Preparazione {settings.preparationMinutes} min</span>
      </div>
      <main className="shop-main">{counterMode && <div className="counter-banner"><Store size={19} /><strong>Ordine al banco</strong><button onClick={() => { setCounterMode(false); setView("kitchen"); }}>Torna in cucina</button></div>}
        {showAccount ? <CustomerAccount key={`${demoWorkspaceId || 'live-account'}:${accountVisit}`} demoWorkspaceId={demoWorkspaceId} onDemoNavigate={navigateDemo} initialSection={accountSection} settings={settings} onBack={browseMenu} onReorder={order => { setShowAccount(false); setReordering(order); }} onFavorite={line => { setCart(previous => [...previous, line]); setShowAccount(false); setCartOpen(true); }} /> : cartOpen ? <CheckoutPage settings={settings} orders={slotOccupancy} cart={cart} setCart={setCart} counterMode={counterMode} onBack={browseMenu} onEdit={openProduct} onSuccess={confirmCustomerOrder} /> : currentOrder ? <OrderTrackingPage order={currentOrder} settings={settings} freshlyConfirmed={freshlyConfirmed} readySound={readySound} onToggleReadySound={toggleReadySound} onBack={() => { setTracking(null); setShowOrders(true); }} onHelp={() => setInfo('about')} onReorder={() => setReordering(currentOrder)} onContinueMenu={browseMenu} /> : showOrders ? <CustomerOrders orders={orders} settings={settings} loading={loading} tab={ordersTab} onTab={setOrdersTab} onOpen={setTracking} onReorder={setReordering} onBrowseMenu={browseMenu} readySound={readySound} onToggleReadySound={toggleReadySound} /> : <>
<CustomerMenu items={activeProducts} categories={activeCategories} loading={loading} onSelect={(id) => openProduct(id)} onInfo={() => setInfo('about')} onCredits={() => setInfo('credits')} cart={<aside className="cart-panel"><CartContents compact cart={cart} settings={settings} onEdit={openProduct} onChange={setCart} /><button data-cart-action className="primary full" disabled={!cart.length || pricedCart.some((p) => !p) || !settings.acceptingOrders} onClick={() => setCartOpen(true)}>{cart.length ? <>Vai al riepilogo <span>{euro(cartTotal)}</span></> : 'Scegli qualcosa di buono'}<i className="cart-add-cue" aria-hidden="true" /></button><p className="cart-footnote"><ShoppingBag size={14} />{mode==='demo'?'Pagamento al ritiro · ordine di prova':'Pagamento al ritiro'}</p></aside>} />
        {widgetOrder && <OrderTrackingWidget order={widgetOrder} preparationMinutes={settings.preparationMinutes} onOpen={() => setTracking(widgetOrder.id)} />}
        </>}
      </main>
      {cart.length > 0 && !showAccount && !cartOpen && !tracking && !showOrders && <button data-cart-action className="mobile-cart primary" onClick={() => setCartOpen(true)}><span><ShoppingBag size={20} /> Vedi carrello · {cartCount}</span><strong>{euro(cartTotal)}</strong><i className="cart-add-cue" aria-hidden="true" /></button>}
    </div> : <div className={`workspace${view === 'kitchen' && fullscreen ? ' kds-hide-chrome' : ''}`}>{canManage && <aside className="workspace-sidebar"><Logo compact name={draft.name} logoId={draftBusiness.identity.logoId} /><p className="sidebar-label">IL TUO LOCALE</p>{primaryManagementSections.map(item => <button key={item.id} aria-label={item.label} aria-current={(view === 'kitchen' ? item.id === 'orders' : section?.group === item.id) ? 'page' : undefined} className={(view === 'kitchen' ? item.id === 'orders' : section?.group === item.id) ? 'active' : ''} onClick={() => item.id === 'orders' ? setView('kitchen') : navigateManagement(item.target)}><item.icon size={19} /><span>{item.id === 'customers' ? 'Clienti' : item.label}</span>{item.id === 'orders' && activeOrderCount > 0 && <b>{activeOrderCount}</b>}</button>)}<div className="sidebar-bottom"><div><span className="avatar">{draft.name.split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase()}</span><span><strong>{draft.name}</strong><small>Spazio privato</small></span></div><button onClick={() => setView('customer')}><Eye size={17} />Vedi il sito cliente</button></div></aside>}
      <main className="workspace-main" key={view === "kitchen" ? "kitchen" : manageTab}>{view === 'kitchen' ? <KitchenBoard orders={orders} settings={settings} savingIds={savingIds} ticketErrors={ticketErrors} sound={sound} lastSync={lastSync} connected={Boolean(lastSync) && !error && !networkDown} fullscreen={fullscreen} onToggleFullscreen={() => setFullscreen(value => !value)} onToggleSound={() => toggleKitchenSound()} onTestSound={() => toggleKitchenSound(true)} onAcknowledge={order => void changeStatus(order, 'received', undefined, { acknowledgeScheduled: true })} onRefresh={() => void refresh()} onCounterOrder={() => { setCounterMode(true); setView('customer'); browseMenu(); }} onStatus={(order, status) => { if (status === 'collected' && order.paymentStatus !== 'paid') setCollecting(order); else void changeStatus(order, status); }} onReject={order => { setRejecting(order); setReason(''); }} onPay={order => void updateKitchen('payment', order, { paymentStatus: 'paid' })} onVerifyAge={order => void updateKitchen('verify-customer-age', order, { documentChecked: true })} onBumpPickup={(order, minutes) => void updateKitchen('pickup', order, { pickup: new Date(Math.max(Date.now(), Date.parse(order.pickup)) + minutes * 60000).toISOString() })} onPrepareBatch={members => void prepareBatch(members)} onPacking={(order, checked, accessories) => void updateKitchen('packing', order, { checked, accessories })} onToggleLine={(order, index) => void updateKitchen('prep', order, { prepDone: order.prepDone?.includes(index) ? order.prepDone.filter(value => value !== index) : [...(order.prepDone ?? []), index] })} /> : manageTab === 'research' ? <><button className="text-button back-link" onClick={() => navigateManagement('menu')}>← Il mio menù</button><Research /></> : <>
        <div className="workspace-heading"><div><span className="eyebrow orange">{section?.group === 'customers' ? 'CLIENTI E PROMOZIONI' : section?.group === 'settings' ? 'IMPOSTAZIONI' : settings.name}</span><h1>{section?.label ?? 'Il tuo menù'}<span>.</span></h1><p>{section?.description}</p></div><div className="heading-actions">{manageTab === 'menu' ? <button className="secondary" onClick={() => navigateManagement('research')}><Search size={16} />Ricerca menù</button> : <span className={'service-pill ' + (shopOpen ? 'enabled' : '')}><i />{shopOpen ? 'Ordini aperti' : settings.acceptingOrders ? 'Locale chiuso' : 'Ordini in pausa'}</span>}</div></div>
        {storedDraft && !dirty && <div className="saved-draft-notice"><span>Hai una bozza su questo dispositivo.</span><button className="secondary" onClick={() => changeDraft(storedDraft)}>Riprendi bozza</button><button className="text-button" onClick={discardDraft}>Scarta</button></div>}
        <ManagementNavigation section={manageTab} onNavigate={navigateManagement} />
        {manageTab !== 'menu' ? <ManagementWorkspace section={manageTab} value={draft} orders={orders} onChange={changeDraft} onNavigate={navigateManagement} onOrders={() => setView('kitchen')} /> : <>
          <MenuManager value={draft} published={settings} stockBusy={savingIds} onStock={(id, soldOut) => void changeStock(id, soldOut)} onChange={changeDraft} onEdit={(id, tab = 'product') => { setEditorTab(tab); setEditingProduct(id); }} onCreate={(categoryId, name) => setNewProduct({ id: 'custom-' + crypto.randomUUID(), categoryId, name })} />
        </>}
      </>}
        {view === 'manage' && <footer className="footer workspace-footer"><span><strong>{settings.name}</strong><span>Buono, semplice, come piace a te.</span></span><div><button onClick={() => setInfo('about')}>Informazioni e allergeni</button><button onClick={() => setInfo('credits')}>Foto e crediti</button>{mode === 'demo' && <span>Demo Kebab Studio</span>}</div></footer>}
      </main></div>}
    {dirty && view !== 'customer' && !(view === 'kitchen' && fullscreen) && <div className="management-savebar" role="region" aria-label="Modifiche da salvare"><div><strong>Bozza non pubblicata</strong><small>Il cliente vede ancora i dati pubblicati. La bozza resta su questo dispositivo.</small>{saveError && <p role="alert">{saveError}</p>}</div><div><button className="secondary" disabled={busy} onClick={discardDraft}>Annulla modifiche</button><button className="secondary" disabled={busy} onClick={saveLocalDraft}>Salva bozza</button><button className="primary" disabled={busy || loading} onClick={() => void save()}><Save size={17} />{busy ? 'Salvataggio…' : 'Pubblica sul menù'}</button></div></div>}
    {selected && configuredProduct(settings, selected) && <ProductFlow key={`${selected}-${editLine}`} product={configuredProduct(settings, selected)!} settings={settings} initial={editLine !== null ? cart[editLine] : undefined} onClose={() => { setSelected(null); if (returnToCheckout) setCartOpen(true); }} onAdd={addLine} />}
    {reordering && <ReorderDialog order={reordering} plan={planReorder(settings, reordering)} onClose={() => setReordering(null)} onConfirm={() => { const plan = planReorder(settings, reordering); setCart(old => [...old, ...plan.lines].slice(0, 30)); setReordering(null); setShowOrders(false); setTracking(null); setCartOpen(true); }} />}
    {editingProduct && <ProductEditor key={editingProduct} id={editingProduct} settings={draft} categoryId={catalogProducts(draft).find(product => product.id === editingProduct)?.categoryId} initialTab={editorTab} value={draft.products[editingProduct]} publishedPrice={settings.products[editingProduct]?.priceCents} onClose={() => setEditingProduct(null)} onSave={(value, edit) => { saveProductDraft(applyMenuEdit(draft, editingProduct, value, edit)); setEditingProduct(null); }} />}
    {newProduct && <ProductEditor key={newProduct.id} id={newProduct.id} settings={draft} categoryId={newProduct.categoryId} value={{ enabled: true, name: newProduct.name, description: "", ingredients: "", priceCents: 600, photoId: "own-photo", allergens: [], mayContain: [], allergensConfirmed: false, optionGroups: [] }} onClose={() => setNewProduct(null)} onSave={(value, edit) => { saveProductDraft(applyMenuEdit({ ...draft, enabledCategories: draft.enabledCategories.includes(newProduct.categoryId) ? draft.enabledCategories : [...draft.enabledCategories, newProduct.categoryId], customProducts: [...(draft.customProducts ?? []), newProduct] }, newProduct.id, value, edit)); setNewProduct(null); }} />}
    {rejecting && <Modal title={`Rifiuta ordine ${pickupLabel(rejecting)}`} onClose={() => setRejecting(null)}><p>Il cliente vedrà il motivo nella pagina del suo ordine.</p><label className="field">Motivo<textarea maxLength={160} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Per esempio: ingrediente esaurito" /></label><button className="primary full" disabled={savingIds.has(rejecting.id) || reason.trim().length < 3} onClick={() => void changeStatus(rejecting, 'rejected', reason)}>Conferma rifiuto</button></Modal>}
    {collecting && <CollectionDialog key={collecting.id} order={collecting} busy={savingIds.has(collecting.id)} onClose={() => setCollecting(null)} onConfirm={collection => void changeStatus(collecting, 'collected', undefined, { collection })} />}
    {info && <Modal title={info === 'credits' ? 'Le immagini del menu' : 'Un menu trasparente'} onClose={() => setInfo(null)} wide={info === 'credits'}>{info === 'credits' ? <><p>Foto illustrative di categoria, non fotografie dei prodotti di un locale torinese. Ogni gestore dovrà scegliere immagini corrispondenti al proprio prodotto.</p><div className="credits-grid">{photoAssets.map((asset) => <div key={asset.id}><FoodPhoto id={asset.id} name={asset.title} /><strong>{asset.author}</strong><a href={asset.pageUrl} target="_blank" rel="noreferrer">Fonte originale <ExternalLink size={12} /></a><a href={asset.licenseUrl} target="_blank" rel="noreferrer">{asset.license}</a><small>{asset.modifications}</small></div>)}</div></> : <InfoContent settings={settings} />}</Modal>}
    {view === 'customer' && business.accounts.enabled && business.referrals.enabled && !loading && !error && !showAccount && !cartOpen && !selected && !info && !tracking && !showOrders && cart.length === 0 && <ReferralPrompt key={`${settings.name}:${business.referrals.rewardCents}:${business.referrals.paidMonths}`} venueName={settings.name} config={business.referrals} onExplore={() => { openAccount('invites'); setCartOpen(false); setTracking(null); setShowOrders(false); }} />}
    {toast && <div key={toast.id} className={toast.kind === 'cart' ? 'toast cart-confirmation' : 'toast'} role="status"><CheckCircle2 size={19} />{toast.text}<button onClick={() => setToast(null)} aria-label="Chiudi avviso"><X size={16} /></button></div>}
  </div></WorkspaceProvider>;
}
