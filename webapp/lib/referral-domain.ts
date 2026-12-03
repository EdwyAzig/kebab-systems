import { BusinessError } from './business-settings.ts';

export type ReferralStage = 'received' | 'interested' | 'subscribed' | 'declined';
export type Referral = {
  id: string; customerId: string; restaurantName: string; createdAt: string;
  status: 'pending' | 'qualified' | 'rewarded' | 'rejected'; paidMonths: number;
  city?: string; address?: string; businessKey?: string; stage?: ReferralStage;
  inviteToken?: string; updatedAt?: string; retryAfter?: string; reason?: string;
  reviewedAt?: string; rewardId?: string; evidence?: string;
  billingRevision?: number;
  location?: { lat: number; lng: number };
  attribution?: 'open' | 'yours' | 'other';
  terms?: { rewardCents: number; paidMonths: number; expiryDays: number };
};
export const commercialPlans = [
  { id: 'essential', name: 'Essenziale', monthlyCents: 3000, setupCents: 5000 },
  { id: 'plus', name: 'Plus', monthlyCents: 5000, setupCents: 10000 },
] as const;
export function normalizeBusiness(value: string) {
  return value.normalize('NFKD').replace(/\p{M}/gu, '').toLocaleLowerCase('it-IT').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(/\s+/g, ' ');
}
export function sameBusinessLocation(first: string | undefined, second: string) {
  return Boolean(first && first.split('|').slice(1).join('|') === second.split('|').slice(1).join('|'));
}
function text(value: unknown, name: string, min: number, max: number) {
  if (typeof value !== 'string' || value.trim().length < min || value.length > max || /[\u0000-\u001f]/.test(value)) throw new BusinessError(`Controlla ${name}.`);
  return value.trim().replace(/\s+/g, ' ');
}
export function referralBusiness(body: Record<string, unknown>) {
  const restaurantName = text(body.restaurantName, 'il nome del locale', 2, 100);
  const city = text(body.city, 'la città', 2, 80);
  const address = text(body.address, 'l’indirizzo completo di numero civico', 4, 150);
  if (!/\d/.test(address)) throw new BusinessError('Inserisci anche il numero civico del locale.');
  let location: { lat: number; lng: number } | undefined;
  if (body.location !== undefined && body.location !== null) {
    const point = body.location as Record<string, unknown>;
    if (typeof point.lat !== 'number' || typeof point.lng !== 'number' || !Number.isFinite(point.lat) || !Number.isFinite(point.lng) || Math.abs(point.lat) > 90 || Math.abs(point.lng) > 180) throw new BusinessError('Posizione sulla mappa non valida.');
    location = { lat: point.lat, lng: point.lng };
  }
  return { restaurantName, city, address, businessKey: [restaurantName, city, address].map(normalizeBusiness).join('|'), ...(location ? { location } : {}) };
}
export function assertReferralAvailable(referrals: Referral[], businessKey: string, customerId: string, now = new Date()) {
  if (referrals.filter(r => r.customerId === customerId && ['pending', 'qualified'].includes(r.status)).length >= 5) throw new BusinessError('Hai già cinque segnalazioni aperte. Attendi il loro esito.');
  const same = referrals.filter(r => r.businessKey === businessKey || sameBusinessLocation(r.businessKey, businessKey));
  if (same.some(r => r.status !== 'rejected')) throw new BusinessError('Questo locale è già segnalato o ha già aderito. Cerca il suo stato prima di proseguire.', 409);
  if (same.some(r => !r.retryAfter || Date.parse(r.retryAfter) > now.getTime())) throw new BusinessError('Il locale ha già declinato. Attendi la data indicata prima di riproporlo.', 409);
}
export function referralLabel(referral: Pick<Referral, 'status' | 'stage'>) {
  if (referral.status === 'rewarded') return 'Buono disponibile';
  if (referral.status === 'qualified') return 'Emissione del buono';
  if (referral.status === 'rejected') return 'Non aderisce';
  if (referral.stage === 'subscribed') return 'Acquisto da verificare';
  if (referral.stage === 'interested') return 'Gestore interessato';
  return 'Segnalazione ricevuta';
}
export function directoryLabel(referral: Pick<Referral, 'status' | 'stage'>) {
  if (referral.status === 'rewarded' || referral.status === 'qualified') return 'Locale aderente';
  return referralLabel(referral);
}
export function directoryEntry(referral: Referral) {
  return { id: referral.id, restaurantName: referral.restaurantName, city: referral.city ?? '', address: referral.address ?? '', status: referral.status, stage: referral.stage, retryAfter: referral.retryAfter, ...(referral.location ? { location: referral.location } : {}) };
}
export function merchantRequest(body: Record<string, unknown>) {
  const business = referralBusiness(body);
  const contactName = text(body.contactName, 'il nome del referente', 2, 80);
  const email = text(body.email, 'l’indirizzo email', 5, 150).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new BusinessError('Inserisci un indirizzo email valido.');
  const phone = text(body.phone, 'il telefono', 6, 30);
  if (!/^[+\d\s().-]+$/.test(phone) || phone.replace(/\D/g, '').length < 6) throw new BusinessError('Inserisci un telefono valido.');
  if (!commercialPlans.some(p => p.id === body.planId)) throw new BusinessError('Scegli una proposta disponibile.');
  if (body.contactConsent !== true) throw new BusinessError('Conferma la richiesta di essere ricontattato.');
  if (body.website) throw new BusinessError('Richiesta non valida.');
  if (typeof body.requestId !== 'string' || !/^[\da-f-]{36}$/i.test(body.requestId)) throw new BusinessError('Ricarica la pagina e riprova.');
  return { ...business, contactName, email, phone, planId: body.planId as string, requestId: body.requestId };
}
