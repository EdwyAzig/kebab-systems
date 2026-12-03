import type { Order } from '../lib/domain';
import { apiUrl, demoRequestHeaders } from './api-url';
import type { CustomerProfile, Referral } from '../lib/customer-service';
import type { Reward } from '../lib/business-domain';
import type { directoryEntry } from '../lib/referral-domain';
export type CustomerData = { authenticated: boolean; signInPath?: string; profile: CustomerProfile | null; orders: Order[]; rewards: Reward[]; referrals: Referral[]; directory: ReturnType<typeof directoryEntry>[]; commercialSiteUrl: string | null; programUnavailable: boolean; balance: { earned: number; spent: number; available: number }; ownerId: string; venueName: string; mode: 'demo' | 'sites'; canReview: boolean; reviewReferrals?: Referral[]; rewardCount?: number; merchantRequests?: { id: string; restaurantName: string; city: string; planId: string; createdAt: string; referralId?: string }[] };
export async function businessApi<T = { ok: boolean }>(action?: string, data: Record<string, unknown> = {}, manage = false): Promise<T> {
  const response = await fetch(apiUrl('business', manage ? { area: 'manage' } : {}), action ? { method: 'POST', headers: { 'Content-Type': 'application/json', ...demoRequestHeaders() }, body: JSON.stringify({ action, ...data }) } : { cache: 'no-store' });
  const result = await response.json() as { error?: string } & T;
  if (!response.ok) throw new Error(result.error ?? 'Operazione non riuscita.');
  return result as T;
}
