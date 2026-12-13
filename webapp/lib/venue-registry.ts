import type { ChatGPTUser } from '../app/chatgpt-auth';
import { defaultSettings, catalogProducts, configuredProduct } from './catalog';
import { businessSettings, BusinessError } from './business-settings';
import { readRecord, writeRecord } from './platform-store';
import { loadSettings as loadLiveSettings, initializeSettings } from './store-supabase';
import { DomainError } from './domain';
import { withWorkspaceScope } from './workspace-scope';
import { useBlobPersistence } from './runtime';

export type Venue = { slug: string; ownerId: string; name: string; published: boolean; createdAt: string };
export function validVenueSlug(value: unknown): value is string { return typeof value === 'string' && /^[a-z0-9][a-z0-9-]{1,46}[a-z0-9]$/.test(value) && !['demo', 'gestione', 'accedi', 'api', 'piattaforma', 'commerciale', 'www'].includes(value); }
export async function venueBySlug(slug: string) { return validVenueSlug(slug) ? (await readRecord<Venue>('venue', slug, 'platform'))?.value ?? null : null; }
export async function ownedVenue(userId: string) {
  const membership = await readRecord<{ slug: string }>('venue-owner', userId, userId);
  const venue = membership ? await venueBySlug(membership.value.slug) : null;
  return venue?.ownerId === userId ? venue : null;
}
export async function createVenue(user: ChatGPTUser, body: Record<string, unknown>) {
  if (!validVenueSlug(body.slug)) throw new BusinessError('Scegli un indirizzo breve: lettere minuscole, numeri e trattini, da 3 a 48 caratteri.');
  if (typeof body.name !== 'string' || body.name.trim().length < 2 || body.name.length > 80) throw new BusinessError('Inserisci il nome del locale.');
  const current = await ownedVenue(user.userId);
  if (!current && !user.canProvisionVenue) throw new BusinessError('Chiedi al team REBITES di abilitare la creazione del locale.', 403);
  if (current && current.slug !== body.slug) throw new BusinessError('Hai già un locale associato a questo accesso.', 409);
  const existing = await venueBySlug(body.slug);
  if (existing && existing.ownerId !== user.userId) throw new BusinessError('Questo indirizzo è già utilizzato. Scegline un altro.', 409);
  const venue = existing ?? { slug: body.slug, ownerId: user.userId, name: body.name.trim(), published: false, createdAt: new Date().toISOString() };
  if (!existing) await writeRecord('venue', venue.slug, 'platform', venue);
  if (!current) {
    const settings = defaultSettings(); settings.name = venue.name; settings.acceptingOrders = false; settings.enabledCategories = [];
    for (const product of Object.values(settings.products)) product.enabled = false;
    const business = businessSettings(settings);
    business.identity.email = typeof body.email === 'string' ? body.email.slice(0, 150) : '';
    business.identity.phone = typeof body.phone === 'string' ? body.phone.slice(0, 30) : '';
    business.identity.address = typeof body.address === 'string' ? body.address.slice(0, 150) : '';
    business.identity.city = typeof body.city === 'string' ? body.city.slice(0, 80) : '';
    settings.business = business;
    await initializeSettings(user.userId, settings);
    const membership = await readRecord<{ slug: string }>('venue-owner', user.userId, user.userId);
    await writeRecord('venue-owner', user.userId, user.userId, { slug: venue.slug }, membership?.version ?? 0);
  }
  return venue;
}
import { assertMenuReviewed } from './menu-publication';
export async function ownerVenueSettings(venue: Venue, user: ChatGPTUser) {
  if (venue.ownerId !== user.userId) throw new BusinessError('Accesso riservato al gestore.', 403);
  const load = () => withWorkspaceScope({ mode: 'live', ownerId: venue.ownerId, authenticated: true, role: 'owner', user, slug: venue.slug }, () => loadLiveSettings(venue.ownerId));
  try { return await load(); }
  catch (error) {
    if (!(error instanceof DomainError) || error.status !== 409 || !useBlobPersistence()) throw error;
    const { readExistingSettings } = await import('./store-blobs');
    const previous = await readExistingSettings(venue.ownerId);
    if (!previous) throw error;
    await initializeSettings(venue.ownerId, previous);
    return load();
  }
}
export async function publishVenue(user: ChatGPTUser, published: boolean) {
  const venue = await ownedVenue(user.userId); if (!venue) throw new BusinessError('Crea prima il locale.', 404);
  if (published) {
    const settings = await ownerVenueSettings(venue, user); assertMenuReviewed(settings); const identity = businessSettings(settings).identity;
    if (!identity.address || !identity.city || !identity.phone) throw new BusinessError('Completa indirizzo, città e telefono in Dati del locale.');
    if (!catalogProducts(settings).some(product => configuredProduct(settings, product.id)?.available)) throw new BusinessError('Aggiungi almeno un prodotto al menù.');
  }
  const record = await readRecord<Venue>('venue', venue.slug, 'platform');
  await writeRecord('venue', venue.slug, 'platform', { ...venue, published }, record!.version);
}
