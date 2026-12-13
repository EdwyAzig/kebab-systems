import type { ChatGPTUser } from '../app/chatgpt-auth';
import type { CartLine, Order } from './domain';
import type { Settings } from './catalog';
import { BusinessError, businessSettings } from './business-settings';
import { allocateLoyaltyPoints, loyaltyBalance, safeFavorite } from './business-domain';
import type { Reward } from './business-domain';
import { readRecord, writeRecord } from './platform-store';
import { isPublicDemoAuth } from './runtime';
import { workspaceScope } from './workspace-scope';

export type CustomerProfile = { id: string; name: string; createdAt: string; consentMarketing: boolean; favorites: { id: string; ownerId: string; venueName: string; title: string; line: CartLine }[]; venues: { id: string; name: string }[]; referralCode: string };
export type { Referral } from './referral-domain';
import type { Referral } from './referral-domain';
export type VenueState = { rewards: Reward[]; referrals: Referral[]; claims: { code: string; key: string; createdAt: string }[]; referralRevisions?: Record<string, number> };
export const emptyVenueState = (): VenueState => ({ rewards: [], referrals: [], claims: [] });
export async function identityId(user: Pick<ChatGPTUser, 'userId'>) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(user.userId));
  return [...new Uint8Array(hash)].map(b => b.toString(16).padStart(2, '0')).join('');
}
export async function orderAccessIds(user: ChatGPTUser, guestUserId?: string) {
  return Promise.all([identityId(user), ...(guestUserId ? [identityId({ userId: guestUserId })] : [])]);
}
export function demoIdentity(_user: ChatGPTUser) { return workspaceScope() ? workspaceScope()!.mode === 'demo' : isPublicDemoAuth(); }
export async function customerProfile(user: ChatGPTUser) { return readRecord<CustomerProfile>('customer', await identityId(user), user.userId); }
export async function venueState(ownerId: string) { return readRecord<VenueState>('business', ownerId, ownerId); }
export async function mutateVenue<T>(ownerId: string, mutation: (state: VenueState) => T): Promise<T> {
  for (let attempt = 0; attempt < 4; attempt++) {
    const stored = await venueState(ownerId);
    const state = stored?.value ?? emptyVenueState();
    const result = mutation(state);
    try { await writeRecord('business', ownerId, ownerId, state, stored?.version ?? 0); return result; }
    catch (error) { if (!(error instanceof BusinessError) || error.status !== 409 || attempt === 3) throw error; }
  }
  throw new BusinessError('Aggiornamento in conflitto. Riprova.', 409);
}
export async function saveProfile(user: ChatGPTUser, ownerId: string, settings: Settings, body: { name?: unknown; consentMarketing?: unknown }) {
  if (!businessSettings(settings).accounts.enabled) throw new BusinessError('Il profilo cliente è disattivato per questo locale.', 409);
  if (typeof body.name !== 'string' || !body.name.trim() || body.name.length > 50 || typeof body.consentMarketing !== 'boolean') throw new BusinessError('Inserisci un nome fino a 50 caratteri.');
  const stored = await customerProfile(user);
  const id = await identityId(user);
  const profile: CustomerProfile = stored?.value ?? { id, name: '', createdAt: new Date().toISOString(), consentMarketing: false, favorites: [], venues: [], referralCode: `INV-${id.slice(0, 10).toUpperCase()}` };
  profile.name = body.name.trim(); profile.consentMarketing = body.consentMarketing;
  if (!profile.venues.some(venue => venue.id === ownerId)) profile.venues.push({ id: ownerId, name: settings.name });
  await writeRecord('customer', id, user.userId, profile, stored?.version ?? 0);
  return profile;
}
export async function saveFavorite(user: ChatGPTUser, ownerId: string, settings: Settings, body: { line?: CartLine; title?: unknown; removeId?: unknown }) {
  const stored = await customerProfile(user);
  if (!stored) throw new BusinessError('Attiva prima il tuo profilo.', 401);
  const profile = stored.value;
  if (typeof body.removeId === 'string') profile.favorites = profile.favorites.filter(item => item.id !== body.removeId || item.ownerId !== ownerId);
  else {
    if (!body.line || typeof body.title !== 'string' || body.title.length > 80) throw new BusinessError('Preferito non valido.');
    if (profile.favorites.length >= 100) throw new BusinessError('Hai raggiunto il limite di 100 preferiti.');
    profile.favorites.push({ id: crypto.randomUUID(), ownerId, venueName: settings.name, title: body.title, line: safeFavorite(body.line) });
  }
  await writeRecord('customer', profile.id, user.userId, profile, stored.version);
}
export function customerSummary(profile: CustomerProfile | null, settings: Settings, orders: Order[], state: VenueState, ownerId: string) {
  const ownOrders = profile ? orders.filter(o => o.customerId === profile.id) : [];
  const rewards = state.rewards.filter(r => r.customerId === profile?.id);
  return { profile, orders: ownOrders, rewards, referrals: state.referrals.filter(r => r.customerId === profile?.id), balance: profile ? loyaltyBalance(ownOrders, rewards, profile.id) : { earned: 0, spent: 0, available: 0 }, ownerId, venueName: settings.name };
}
export async function redeemLoyalty(ownerId: string, customerId: string, settings: Settings, orders: Order[]) {
  const config = businessSettings(settings).loyalty;
  if (!config.enabled) throw new BusinessError('Il programma fedeltà è disattivato.');
  return mutateVenue(ownerId, state => {
    const balance = loyaltyBalance(orders, state.rewards, customerId);
    if (balance.available < config.rewardPoints) throw new BusinessError('Non hai ancora abbastanza punti.');
    const at = new Date();
    const reward: Reward = { id: crypto.randomUUID(), code: `PREMIO-${crypto.randomUUID().slice(0, 8).toUpperCase()}`, customerId, ownerId, name: config.name, valueCents: config.rewardCents, createdAt: at.toISOString(), expiresAt: new Date(at.getTime() + config.expiryDays * 86400000).toISOString(), source: 'loyalty', pointsSpent: config.rewardPoints };
    reward.pointDebits = allocateLoyaltyPoints(orders, state.rewards, customerId, config.rewardPoints);
    state.rewards.push(reward); return reward;
  });
}
