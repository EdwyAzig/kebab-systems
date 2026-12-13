import { allergens, categories, configuredProduct, defaultSettings, catalogProducts } from './catalog.ts';
import type { AllergenId, Settings } from './catalog.ts';
import { optionIcons } from './option-config.ts';
import { resolveFriesGroup } from './menu-editing.ts';
import { isValidServiceTime, parseServiceMinutes } from './pickup-slots.ts';
import { validateBusinessSettings } from './business-settings.ts';
import { isBeerOption, isBeerProduct } from './beer.ts';
export class DomainError extends Error { status: number; constructor(message: string, status = 400) { super(message); this.status = status; } }
export type CartLine = { productId: string; quantity: number; selections: Record<string, string[]>; note: string };
export type OrderLine = CartLine & { name: string; unitPriceCents: number; totalCents: number; choices: string[]; omitted: string[]; allergens: AllergenId[]; mayContain: AllergenId[]; allergensConfirmed: boolean; containsBeer?: boolean };
export type OrderStatus = 'received' | 'preparing' | 'ready' | 'collected' | 'rejected';
export type PaymentStatus = 'unpaid' | 'paid' | 'refunded';
/** Customer order. Preparation (`status`) and payment (`paymentStatus`) stay independent. */
export type Order = {
  requiresAdultAccount?: boolean;
  customerAgeVerifiedAt?: string;
  acknowledgedAt?: string;
  collection?: { at: string; mode: 'paid' | 'unpaid_override'; reason?: string };
  accessCustomerId?: string;
  paymentProvider?: 'stripe' | 'mollie' | 'paypal' | 'satispay';
  paymentMode?: 'test' | 'live';
  customerId?: string;
  idempotencyKey?: string;
  rewardCode?: string;
  promotionCode?: string;
  subtotalCents?: number;
  discountCents?: number;
  loyalty?: { points: number; expiresAt: string; rewardPoints: number; rewardCents: number };
  packingChecked?: number[];
  packingAccessories?: boolean;
  packingRequired?: boolean;
  packingAccessoriesRequired?: boolean;
  id: string;
  /** Internal unique demo code, e.g. AFA95D — not shown as the pickup number. */
  code: string;
  /** Daily per-venue pickup sequence, shown as #001. */
  pickupNumber?: number;
  createdAt: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  /** Timestamps for each preparation step (customer timeline). */
  statusAt?: Partial<Record<OrderStatus, string>>;
  totalCents: number;
  lines: OrderLine[];
  customerName: string;
  /** Optional general note for the whole order (not a line note). */
  customerNote?: string;
  pickup: string;
  rejectionReason?: string;
  version: number;
  channel?: 'web' | 'counter';
  /** Line indexes marked ready on the kitchen ticket (synced across stations). */
  prepDone?: number[];
  /**
   * Reserved for later customer features (not implemented in this delivery):
   * qrPayload, digitalReceiptUrl, reviewScore, loyaltyPointsEarned, pushSubscriptionId.
   */
};
/** Active payment method for the demo. Card/wallet remain future union members. */
export type PaymentMethod = 'pay_at_pickup';
function fail(condition: unknown, message: string, status = 400): asserts condition { if (!condition) throw new DomainError(message, status); }
export function priceLine(settings: Settings, input: CartLine): OrderLine {
  fail(input && typeof input.productId === 'string', 'Prodotto non valido.');
  const product = configuredProduct(settings, input.productId);
  fail(product?.available, 'Questo prodotto non è più disponibile.', 409);
  fail(Number.isInteger(input.quantity) && input.quantity >= 1 && input.quantity <= 20, 'Scegli una quantità tra 1 e 20.');
  fail(input.selections && typeof input.selections === 'object' && !Array.isArray(input.selections), 'Opzioni non valide.');
  fail(Object.keys(input.selections).every((id) => product.optionGroups.some((g) => g.id === id)), 'Gruppo di opzioni sconosciuto.');
  fail(typeof input.note === 'string' && input.note.length <= 160, 'La nota può contenere al massimo 160 caratteri.');
  let unitPriceCents = product.priceCents;
  let containsBeer = isBeerProduct(product);
  const choices: string[] = [], omitted: string[] = [];
  const contains = new Set<AllergenId>(product.allergens);
  for (const group of product.optionGroups) {
    const selected = input.selections[group.id] ?? [];
    fail(Array.isArray(selected) && selected.length >= group.min && selected.length <= group.max && new Set(selected).size === selected.length, `Controlla la selezione: ${group.name}.`);
    for (const id of selected) {
      const option = group.options.find((o) => o.id === id);
      fail(option && option.enabled !== false, 'Una delle opzioni non è disponibile.');
      unitPriceCents += option.priceCents;
      containsBeer ||= isBeerOption(option, group.id === 'drink');
      choices.push(option.name);
      for (const allergen of option.allergens) contains.add(allergen);
    }
    for (const id of group.defaults.filter((id) => !selected.includes(id))) {
      const option = group.options.find((o) => o.id === id);
      if (option && group.id === 'vegetables') omitted.push(`Senza ${option.name.toLowerCase()}`);
    }
  }
  fail(Number.isSafeInteger(unitPriceCents) && unitPriceCents >= 50, 'Il totale del prodotto non è valido.');
  return { ...input, name: product.name, unitPriceCents, totalCents: unitPriceCents * input.quantity, choices, omitted, allergens: [...contains], mayContain: product.mayContain, allergensConfirmed: product.allergensConfirmed, containsBeer: containsBeer || undefined };
}
export function quote(settings: Settings, lines: CartLine[]) {
  fail(settings.acceptingOrders, 'Gli ordini sono momentaneamente in pausa.', 409);
  fail(Array.isArray(lines) && lines.length > 0 && lines.length <= 30, 'Il carrello deve contenere da 1 a 30 prodotti.');
  const priced = lines.map((line) => priceLine(settings, line));
  return { lines: priced, totalCents: priced.reduce((sum, line) => sum + line.totalCents, 0) };
}
export function validateSettings(input: Settings): Settings {
  fail(input && typeof input === 'object', 'Configurazione non valida.');
  if (input.business) input = { ...input, business: validateBusinessSettings(input.business) };
  fail(typeof input.name === 'string' && input.name.trim().length > 0 && input.name.length <= 60, 'Inserisci un nome fino a 60 caratteri.');
  fail(typeof input.tagline === 'string' && input.tagline.length <= 120, 'Descrizione del locale troppo lunga.');
  fail(typeof input.acceptingOrders === 'boolean' && [10, 15, 20, 30].includes(input.preparationMinutes), 'Impostazioni servizio non valide.');
  const scheduledPickupEnabled = input.scheduledPickupEnabled ?? true;
  const slotMinutes = input.slotMinutes ?? 15;
  const ordersPerSlot = input.ordersPerSlot ?? 4;
  const serviceHours = input.serviceHours ?? { open: '11:00', close: '22:30' };
  fail(typeof scheduledPickupEnabled === 'boolean', 'Preferenza ritiro programmato non valida.');
  fail(slotMinutes === 10 || slotMinutes === 15, 'Durata fascia non valida.');
  fail(Number.isInteger(ordersPerSlot) && ordersPerSlot >= 1 && ordersPerSlot <= 20, 'Capacità per fascia non valida.');
  fail(
    serviceHours && typeof serviceHours === 'object' &&
    isValidServiceTime(serviceHours.open) && isValidServiceTime(serviceHours.close) &&
    parseServiceMinutes(serviceHours.close) - parseServiceMinutes(serviceHours.open) >= slotMinutes,
    'Orario di servizio non valido.',
  );
  fail(Array.isArray(input.enabledCategories) && new Set(input.enabledCategories).size === input.enabledCategories.length && input.enabledCategories.every((id) => categories.some((c) => c.id === id)), 'Categorie non valide.');
  fail(input.products && typeof input.products === 'object', 'Prodotti mancanti.');
  fail(input.friesPackaging === undefined || ['box', 'plastic', 'both'].includes(input.friesPackaging), 'Confezione patatine non valida.');
  const clean = defaultSettings();
  const custom = input.customProducts ?? [];
  fail(Array.isArray(custom) && custom.length <= 100 && custom.every((p) => p && typeof p === 'object') && new Set(custom.map((p) => p.id)).size === custom.length, 'Prodotti personalizzati non validi.');
  for (const item of custom) {
    fail(typeof item.id === 'string' && /^custom-[a-f0-9-]{36}$/.test(item.id) && categories.some((c) => c.id === item.categoryId), 'Prodotto personalizzato non valido.');
    fail(input.products[item.id] && Array.isArray(input.products[item.id].optionGroups), 'Scheda del prodotto libero mancante.');
  }
  clean.customProducts = custom.map((item) => ({ id: item.id, categoryId: item.categoryId }));
  const validAllergens = new Set<string>(allergens.map(([id]) => id));
  for (const product of catalogProducts(input)) {
    const p = input.products[product.id];
    fail(p && typeof p.enabled === 'boolean' && typeof p.allergensConfirmed === 'boolean', `Scheda incompleta: ${product.name}.`);
    fail(typeof p.name === 'string' && p.name.trim().length > 0 && p.name.length <= 80 && typeof p.description === 'string' && p.description.length <= 350 && typeof p.ingredients === 'string' && p.ingredients.length <= 600, `Testi non validi: ${product.name}.`);
    fail(Number.isSafeInteger(p.priceCents) && p.priceCents >= 50 && p.priceCents <= 10000, `Prezzo non valido: ${product.name}.`);
    fail(typeof p.photoId === 'string' && /^[a-z0-9-]{1,80}$/.test(p.photoId), 'Foto non valida.');
    for (const list of [p.allergens, p.mayContain]) fail(Array.isArray(list) && list.length <= 14 && new Set(list).size === list.length && list.every((id) => validAllergens.has(id)), 'Allergeni non validi.');
    fail(Array.isArray(p.optionGroups) && p.optionGroups.length <= 12, 'Puoi inserire fino a 12 gruppi di personalizzazione.');
    const seenGroups = new Set();
    const optionGroups = p.optionGroups.map((group) => {
      fail(group && typeof group === 'object' && typeof group.id === 'string' && /^[a-z0-9-]{1,80}$/.test(group.id) && !seenGroups.has(group.id) && typeof group.name === 'string' && group.name.trim() && group.name.length <= 60, 'Gruppo non valido.');
      seenGroups.add(group.id);
      fail(group.enabled === undefined || typeof group.enabled === 'boolean', 'Disponibilità gruppo non valida.');
      fail(Number.isInteger(group.min) && Number.isInteger(group.max) && group.min >= 0 && group.max >= 1 && group.min <= group.max && group.max <= 40 && Array.isArray(group.options) && group.options.length <= 40 && Array.isArray(group.defaults), 'Limiti del gruppo non validi.');
      const seenOptions = new Set();
      const options = group.options.map((option) => {
        fail(option && typeof option === 'object' && typeof option.id === 'string' && /^[a-z0-9-]{1,80}$/.test(option.id) && !seenOptions.has(option.id), 'Opzione non valida.');
        seenOptions.add(option.id);
        fail(typeof option.name === 'string' && option.name.trim() && option.name.length <= 60 && Number.isSafeInteger(option.priceCents) && option.priceCents >= (group.id === 'size' ? -5000 : 0) && option.priceCents <= 5000, 'Nome o prezzo opzione non valido.');
        fail(option.enabled === undefined || typeof option.enabled === 'boolean', 'Disponibilità opzione non valida.');
        fail(Array.isArray(option.allergens) && option.allergens.length <= 14 && option.allergens.every((id) => validAllergens.has(id)), 'Allergeni opzione non validi.');
        fail(option.icon === undefined || optionIcons.some(([id]) => id === option.icon), 'Icona opzione non valida.');
        fail(option.photoId === undefined || typeof option.photoId === 'string' && /^[a-z0-9-]{1,80}$/.test(option.photoId), 'Foto opzione non valida.');
        return { id: option.id, name: option.name.trim(), priceCents: option.priceCents, allergens: [...new Set(option.allergens)], enabled: option.enabled !== false, ...(option.icon ? { icon: option.icon } : {}), ...(option.photoId ? { photoId: option.photoId } : {}) };
      });
      const available = options.filter((option) => option.enabled);
      fail(group.enabled === false || (available.length > 0 && available.length >= group.min), 'Lascia disponibile almeno una scelta per i gruppi attivi e rispetta il minimo.');
      fail(group.defaults.length <= 40 && new Set(group.defaults).size === group.defaults.length && group.defaults.every((id) => typeof id === 'string' && options.some((option) => option.id === id)), 'Preselezioni del gruppo non valide.');
      const defaults = group.defaults.filter((id) => available.some((option) => option.id === id)).slice(0, group.max);
      for (const option of available) { if (defaults.length >= group.min) break; if (!defaults.includes(option.id)) defaults.push(option.id); }
      return { id: group.id, name: group.name.trim(), enabled: group.enabled !== false, min: group.min, max: group.max, options, defaults };
    });
    let minimumPrice = p.priceCents;
    for (const group of optionGroups.map(item => resolveFriesGroup(item, input.friesPackaging)).filter((item) => item.enabled)) {
      fail(group.options.filter(option => option.enabled !== false).length >= Math.max(1, group.min), `Controlla la confezione delle patatine in ${p.name}.`);
      const prices = group.options.filter((option) => option.enabled).map((option) => option.priceCents).sort((a, b) => a - b);
      const count = Math.min(group.max, Math.max(group.min, prices.filter((price) => price < 0).length));
      minimumPrice += prices.slice(0, count).reduce((sum, price) => sum + price, 0);
    }
    fail(minimumPrice >= 50, `I formati di ${p.name} devono costare almeno 0,50 €.`);
    if (p.menuPhoto !== undefined) {
      fail(p.menuPhoto && typeof p.menuPhoto === 'object' && !Array.isArray(p.menuPhoto) && Object.keys(p.menuPhoto).every(key => ['side', 'drink'].includes(key)), 'Composizione della foto non valida.');
      for (const groupId of ['side', 'drink'] as const) {
        const choice = p.menuPhoto[groupId];
        fail(choice === null || typeof choice === 'string' && optionGroups.some(group => group.id === groupId && group.options.some(option => option.id === choice)), 'Scelta della foto non valida.');
      }
    }
    if (p.menuPhoto !== undefined) {
      fail(p.menuPhoto && typeof p.menuPhoto === 'object' && !Array.isArray(p.menuPhoto) && Object.keys(p.menuPhoto).every(key => ['side', 'drink'].includes(key)), 'Composizione della foto non valida.');
      for (const groupId of ['side', 'drink'] as const) {
        const choice = p.menuPhoto[groupId];
        fail(choice === null || typeof choice === 'string' && optionGroups.some(group => group.id === groupId && group.options.some(option => option.id === choice)), 'Scelta della foto non valida.');
      }
    }
    fail(p.soldOutOn === undefined || typeof p.soldOutOn === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(p.soldOutOn), 'Giorno esaurimento non valido.');
    clean.products[product.id] = { ...(p.soldOutOn ? { soldOutOn: p.soldOutOn } : {}), enabled: p.enabled, name: p.name.trim(), description: p.description, ingredients: p.ingredients, priceCents: p.priceCents, photoId: p.photoId, allergens: p.allergens, mayContain: p.mayContain, allergensConfirmed: p.allergensConfirmed, optionGroups, ...(p.menuPhoto ? { menuPhoto: { side: p.menuPhoto.side, drink: p.menuPhoto.drink } } : {}) };
  }
  return {
    ...clean,
    ...(input.business ? { business: input.business } : {}),
    friesPackaging: input.friesPackaging ?? 'both',
    name: input.name.trim(),
    tagline: input.tagline,
    acceptingOrders: input.acceptingOrders,
    preparationMinutes: input.preparationMinutes,
    scheduledPickupEnabled,
    slotMinutes,
    ordersPerSlot,
    serviceHours: { open: serviceHours.open, close: serviceHours.close },
    enabledCategories: input.enabledCategories,
  };
}
export function nextStatusAllowed(current: OrderStatus, next: OrderStatus) {
  return ({
    received: ['preparing', 'rejected'],
    preparing: ['ready', 'received'],
    ready: ['collected', 'preparing'],
    collected: [],
    rejected: [],
  } as Record<OrderStatus, OrderStatus[]>)[current]?.includes(next) ?? false;
}
