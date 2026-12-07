import { BusinessError } from './business-settings';
import { liveUser, cookieValue } from './live-auth';
import { ownedVenue, venueBySlug } from './venue-registry';
import { withWorkspaceScope, type WorkspaceScope } from './workspace-scope';
import { tenantSlugFromHost } from './tenant-host';

export async function withLiveVenue(request: Request, action: () => Promise<Response>, ownerOnly = false) {
  try {
    const url = new URL(request.url);
    const hostSlug = tenantSlugFromHost(request.headers.get('host') ?? url.host, process.env.REBITES_TENANT_DOMAIN);
    const requestedSlug = url.searchParams.get('venue');
    if (hostSlug && requestedSlug && hostSlug !== requestedSlug) return Response.json({ error: 'Il locale non è disponibile a questo indirizzo.' }, { status: 404 });
    const user = await liveUser();
    const slug = hostSlug ?? requestedSlug;
    const venue = slug ? await venueBySlug(slug) : user ? await ownedVenue(user.userId) : null;
    if (!venue || (!venue.published && venue.ownerId !== user?.userId)) return Response.json({ error: 'Il locale non è ancora disponibile.' }, { status: 404 });
    const owner = user?.userId === venue.ownerId;
    if (ownerOnly && !owner) return Response.json({ error: 'Accedi come gestore del locale.' }, { status: 403 });
    const existingGuest = cookieValue(request.headers.get('cookie'), 'kebab_guest');
    const guest = existingGuest ?? Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('base64url');
    const scope: WorkspaceScope = { mode: 'live', ownerId: venue.ownerId, authenticated: Boolean(user), role: owner ? 'owner' : 'customer', slug: venue.slug, user: user ?? { userId: `guest:${guest}`, email: '', displayName: 'Ospite', fullName: null } };
    const response = await withWorkspaceScope(scope, action);
    if (!existingGuest && !user) response.headers.append('Set-Cookie', `kebab_guest=${guest}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000${new URL(request.url).protocol === 'https:' ? '; Secure' : ''}`);
    response.headers.set('Cache-Control', 'no-store');
    return response;
  } catch (error) { return Response.json({ error: error instanceof BusinessError ? error.message : 'Servizio temporaneamente non disponibile.' }, { status: error instanceof BusinessError ? error.status : 503 }); }
}
