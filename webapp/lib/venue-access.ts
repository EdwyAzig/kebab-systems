import { BusinessError } from './business-settings';
import { readRecord, writeRecord } from './platform-store';
import type { Venue } from './venue-registry';
import type { WorkspaceRole } from './workspace-scope';

const namespace = 'venue-kitchen';
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
type KitchenAccess = { accounts: string[] };

export async function kitchenAccounts(venue: Venue) {
  return (await readRecord<KitchenAccess>(namespace, venue.slug, venue.ownerId))?.value.accounts ?? [];
}

export async function venueRole(venue: Venue, userId?: string): Promise<WorkspaceRole> {
  if (userId === venue.ownerId) return 'owner';
  return userId && (await kitchenAccounts(venue)).includes(userId) ? 'kitchen' : 'customer';
}

export async function setKitchenAccount(venue: Venue, actorId: string, accountId: unknown, enabled: unknown) {
  if (actorId !== venue.ownerId) throw new BusinessError('Solo il gestore può modificare gli accessi.', 403);
  if (typeof accountId !== 'string' || !uuid.test(accountId) || typeof enabled !== 'boolean') throw new BusinessError('Indica un ID account valido.');
  const id = accountId.toLowerCase();
  if (id === venue.ownerId) throw new BusinessError('L’account del gestore ha già accesso.');
  const existing = await readRecord<KitchenAccess>(namespace, venue.slug, venue.ownerId);
  const accounts = new Set(existing?.value.accounts);
  if (enabled === accounts.has(id)) return [...accounts];
  if (enabled && accounts.size >= 50) throw new BusinessError('Hai raggiunto il limite di 50 accessi cucina.', 409);
  if (enabled) accounts.add(id); else accounts.delete(id);
  const updated = [...accounts];
  await writeRecord(namespace, venue.slug, venue.ownerId, { accounts: updated }, existing?.version ?? 0);
  return updated;
}

const kitchenActions = new Set(['order', 'status', 'pickup', 'payment', 'prep', 'packing', 'verify-customer-age']);
export function mayWriteStudio(role: WorkspaceRole, action: unknown) {
  return role === 'owner' || (typeof action === 'string' && (role === 'kitchen' ? kitchenActions.has(action) : action === 'order'));
}
