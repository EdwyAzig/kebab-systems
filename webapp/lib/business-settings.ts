import type { Settings } from './catalog.ts';

export class BusinessError extends Error { status: number; constructor(message: string, status = 400) { super(message); this.status = status; } }
export type ServiceWindow = { open: string; close: string };
export type Promotion = {
  id: string; name: string; code: string; enabled: boolean; kind: 'percent' | 'fixed'; value: number;
  minimumCents: number; startsOn: string; endsOn: string; weekdays: number[];
  startTime: string; endTime: string; productIds: string[]; firstOrderOnly: boolean; maximumUses: number;
};
export type BusinessSettings = {
  identity: { legalName: string; vatNumber: string; address: string; city: string; postalCode: string; phone: string; email: string; website: string; logoId: string; coverId: string; accent: string; pickupInstructions: string; description: string };
  schedule: { enabled: boolean; week: ServiceWindow[][]; exceptions: { date: string; label: string; windows: ServiceWindow[] }[] };
  payments: {
    providers: string[];
    methods: string[];
    payAtPickup: boolean;
    cashAtPickup: boolean;
    cardAtPickup: boolean;
    maximumPickupCents: number;
    minimumOrderCents: number;
    stripeConnect: { accountId: string; connectionStatus: 'not_connected' | 'onboarding' | 'ready'; chargesEnabled: boolean; updatedAt: string };
  };
  promotions: Promotion[];
  accounts: { enabled: boolean };
  loyalty: { enabled: boolean; name: string; centsPerPoint: number; rewardPoints: number; rewardCents: number; expiryDays: number };
  referrals: { enabled: boolean; rewardCents: number; paidMonths: number; expiryDays: number };
  packing: { enabled: boolean; checkAccessories: boolean };
  kitchen: { batchPreparationEnabled: boolean };
};
export function defaultBusinessSettings(): BusinessSettings {
  return {
    identity: { legalName: '', vatNumber: '', address: '', city: '', postalCode: '', phone: '', email: '', website: '', logoId: '', coverId: '', accent: '#c9490a', pickupInstructions: '', description: '' },
    schedule: { enabled: false, week: Array.from({ length: 7 }, () => [{ open: '11:00', close: '22:30' }]), exceptions: [] },
    payments: {
      providers: [],
      methods: [],
      payAtPickup: true,
      cashAtPickup: true,
      cardAtPickup: true,
      maximumPickupCents: 0,
      minimumOrderCents: 0,
      stripeConnect: { accountId: '', connectionStatus: 'not_connected', chargesEnabled: false, updatedAt: '' },
    },
    promotions: [], accounts: { enabled: true },
    loyalty: { enabled: false, name: 'Punti fedeltà', centsPerPoint: 100, rewardPoints: 100, rewardCents: 500, expiryDays: 365 },
    referrals: { enabled: true, rewardCents: 1500, paidMonths: 1, expiryDays: 90 },
    packing: { enabled: false, checkAccessories: true },
    kitchen: { batchPreparationEnabled: false },
  };
}
export function businessSettings(settings: Pick<Settings, 'business'>): BusinessSettings {
  const defaults = defaultBusinessSettings();
  const stored = settings.business;
  return { ...defaults, ...stored,
    identity: { ...defaults.identity, ...stored?.identity }, schedule: { ...defaults.schedule, ...stored?.schedule },
    payments: {
      ...defaults.payments,
      ...stored?.payments,
      stripeConnect: { ...defaults.payments.stripeConnect, ...stored?.payments?.stripeConnect },
    },
    accounts: { ...defaults.accounts, ...stored?.accounts },
    loyalty: { ...defaults.loyalty, ...stored?.loyalty }, referrals: { ...defaults.referrals, ...stored?.referrals }, packing: { ...defaults.packing, ...stored?.packing }, kitchen: { ...defaults.kitchen, ...stored?.kitchen },
  };
}
const hm = /^([01]\d|2[0-3]):[0-5]\d$/;
export function validDate(value: string) { return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(`${value}T12:00:00Z`)) && new Date(`${value}T12:00:00Z`).toISOString().slice(0, 10) === value; }
function ensure(value: unknown, message: string): asserts value { if (!value) throw new BusinessError(message); }
function text(value: unknown, maximum: number) { ensure(typeof value === 'string' && value.length <= maximum, 'Testo delle impostazioni non valido.'); return value.trim(); }
function number(value: unknown, min: number, max: number) { ensure(Number.isSafeInteger(value) && Number(value) >= min && Number(value) <= max, 'Importo o limite non valido.'); return Number(value); }
function flag(value: unknown) { ensure(typeof value === 'boolean', 'Preferenza non valida.'); return value; }
function windows(value: ServiceWindow[]) {
  ensure(Array.isArray(value) && value.length <= 3, 'Puoi configurare fino a tre turni al giorno.');
  const result = value.map(w => { ensure(w && hm.test(w.open) && hm.test(w.close) && w.open < w.close, 'Ogni turno deve terminare dopo l’apertura. Dividi i turni notturni tra i due giorni.'); return { open: w.open, close: w.close }; }).sort((a, b) => a.open.localeCompare(b.open));
  ensure(result.every((w, i) => i === 0 || result[i - 1].close <= w.open), 'I turni di apertura si sovrappongono.'); return result;
}
export function validateBusinessSettings(input: BusinessSettings): BusinessSettings {
  ensure(input && typeof input === 'object', 'Impostazioni azienda non valide.');
  const value = businessSettings({ business: input });
  const identity = Object.fromEntries(Object.keys(defaultBusinessSettings().identity).map(key => [key, text(value.identity[key as keyof BusinessSettings['identity']], ['description', 'pickupInstructions'].includes(key) ? 600 : 160)])) as BusinessSettings['identity'];
  ensure(/^#[\da-f]{6}$/i.test(identity.accent), 'Scegli un colore valido.');
  for (const id of [identity.logoId, identity.coverId]) ensure(!id || /^upload-[a-f0-9-]{36}$/.test(id), 'Immagine aziendale non valida.');
  ensure(!identity.email || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identity.email), 'Indirizzo email del locale non valido.');
  ensure(!identity.phone || /^[+\d\s().-]{3,30}$/.test(identity.phone), 'Numero di telefono non valido.');
  if (identity.website) { try { ensure(new URL(identity.website).protocol === 'https:', 'Usa un sito HTTPS.'); } catch { throw new BusinessError('Indirizzo del sito non valido.'); } }
  ensure(Array.isArray(value.schedule.week) && value.schedule.week.length === 7, 'Configura tutti i sette giorni.');
  ensure(Array.isArray(value.schedule.exceptions) && value.schedule.exceptions.length <= 60, 'Troppe eccezioni al calendario.');
  const exceptions = value.schedule.exceptions.map(item => { ensure(item && validDate(item.date), 'Data di chiusura non valida.'); return { date: item.date, label: text(item.label, 80), windows: windows(item.windows) }; });
  ensure(new Set(exceptions.map(item => item.date)).size === exceptions.length, 'Ci sono date straordinarie duplicate.');
  const payments = value.payments;
  for (const list of [payments.providers, payments.methods]) ensure(Array.isArray(list) && list.length <= 40 && new Set(list).size === list.length && list.every(id => typeof id === 'string' && /^[a-z0-9_-]{1,40}$/.test(id)), 'Selezione dei pagamenti non valida.');
  const stripeConnectInput = payments.stripeConnect ?? defaultBusinessSettings().payments.stripeConnect;
  ensure(stripeConnectInput && typeof stripeConnectInput === 'object', 'Stato Stripe non valido.');
  const stripeStatus = stripeConnectInput.connectionStatus;
  ensure(stripeStatus === 'not_connected' || stripeStatus === 'onboarding' || stripeStatus === 'ready', 'Stato collegamento Stripe non valido.');
  ensure(typeof stripeConnectInput.accountId === 'string' && stripeConnectInput.accountId.length <= 80 && (!stripeConnectInput.accountId || /^acct_[a-zA-Z0-9]+$/.test(stripeConnectInput.accountId)), 'Conto Stripe non valido.');
  ensure(typeof stripeConnectInput.updatedAt === 'string' && stripeConnectInput.updatedAt.length <= 40, 'Data collegamento Stripe non valida.');
  const stripeConnect = {
    accountId: stripeConnectInput.accountId,
    connectionStatus: stripeStatus,
    chargesEnabled: flag(stripeConnectInput.chargesEnabled),
    updatedAt: stripeConnectInput.updatedAt,
  };
  ensure(Array.isArray(value.promotions) && value.promotions.length <= 50, 'Puoi gestire fino a 50 promozioni.');
  const promotions = value.promotions.map(p => {
    ensure(p && /^[a-f0-9-]{36}$/.test(p.id), 'Promozione non valida.');
    const code = text(p.code, 30).toUpperCase(); ensure(/^[A-Z0-9_-]{3,30}$/.test(code), 'Usa un codice da 3 a 30 lettere, numeri o trattini.');
    ensure(p.kind === 'percent' || p.kind === 'fixed', 'Tipo di sconto non valido.');
    ensure((!p.startsOn || validDate(p.startsOn)) && (!p.endsOn || validDate(p.endsOn)) && (!p.startsOn || !p.endsOn || p.startsOn <= p.endsOn), 'Controlla le date della promozione.');
    ensure(Array.isArray(p.weekdays) && p.weekdays.length > 0 && p.weekdays.every(day => Number.isInteger(day) && day >= 0 && day <= 6), 'Scegli almeno un giorno per la promozione.');
    ensure(hm.test(p.startTime) && hm.test(p.endTime) && p.startTime < p.endTime, 'Orari della promozione non validi.');
    ensure(Array.isArray(p.productIds) && p.productIds.length <= 200 && p.productIds.every(id => typeof id === 'string' && id.length < 100), 'Prodotti della promozione non validi.');
    const name = text(p.name, 80); ensure(name.length > 0, 'Dai un nome alla promozione.');
    return { id: p.id, name, code, enabled: flag(p.enabled), kind: p.kind, value: number(p.value, 1, p.kind === 'percent' ? 100 : 10000), minimumCents: number(p.minimumCents, 0, 100000), startsOn: p.startsOn, endsOn: p.endsOn, weekdays: [...new Set(p.weekdays)], startTime: p.startTime, endTime: p.endTime, productIds: [...new Set(p.productIds)], firstOrderOnly: flag(p.firstOrderOnly), maximumUses: number(p.maximumUses, 0, 1000000) };
  });
  ensure(new Set(promotions.map(p => p.code)).size === promotions.length, 'Due promozioni usano lo stesso codice.');
  return { identity, schedule: { enabled: flag(value.schedule.enabled), week: value.schedule.week.map(windows), exceptions },
    payments: {
      providers: [...payments.providers],
      methods: [...payments.methods],
      payAtPickup: flag(payments.payAtPickup),
      cashAtPickup: flag(payments.cashAtPickup),
      cardAtPickup: flag(payments.cardAtPickup),
      maximumPickupCents: number(payments.maximumPickupCents, 0, 1000000),
      minimumOrderCents: number(payments.minimumOrderCents, 0, 1000000),
      stripeConnect,
    },
    promotions, accounts: { enabled: flag(value.accounts.enabled) },
    loyalty: { enabled: flag(value.loyalty.enabled), name: text(value.loyalty.name, 60), centsPerPoint: number(value.loyalty.centsPerPoint, 1, 100000), rewardPoints: number(value.loyalty.rewardPoints, 1, 1000000), rewardCents: number(value.loyalty.rewardCents, 1, 10000), expiryDays: number(value.loyalty.expiryDays, 1, 3650) },
    referrals: { enabled: flag(value.referrals.enabled), rewardCents: number(value.referrals.rewardCents, 1, 1500), paidMonths: number(value.referrals.paidMonths, 1, 24), expiryDays: number(value.referrals.expiryDays, 1, 365) },
    packing: { enabled: flag(value.packing.enabled), checkAccessories: flag(value.packing.checkAccessories) },
    kitchen: { batchPreparationEnabled: flag(value.kitchen.batchPreparationEnabled) },
  };
}
