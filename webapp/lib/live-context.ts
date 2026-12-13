import { BusinessError } from './business-settings';
import { liveCustomer, liveUser, cookieValue } from './live-auth';
import { ownedVenue, venueBySlug } from './venue-registry';
import { withWorkspaceScope, type WorkspaceScope } from './workspace-scope';
import { tenantSlugFromHost } from './tenant-host';
import { venueRole } from './venue-access';
import { privateHeaders, requireSameOrigin } from './request-safety';
import { checkRate, connectionKey } from './request-rate';
import { requireLiveEnvironment } from './runtime';

export async function withLiveVenue(request: Request, action: () => Promise<Response>, ownerOnly = false) {
  try {
    requireLiveEnvironment();
    const url = new URL(request.url);
    if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method)) requireSameOrigin(request);
    const hostSlug = tenantSlugFromHost(request.headers.get('host') ?? url.host, process.env.REBITES_TENANT_DOMAIN);
    const requestedSlug = url.searchParams.get('venue');
    if (hostSlug && requestedSlug && hostSlug !== requestedSlug) return Response.json({ error: 'Il locale non è disponibile a questo indirizzo.' }, { status: 404, headers: privateHeaders });
    const staff = await liveUser();
    const slug = hostSlug ?? requestedSlug;
    const venue = slug ? await venueBySlug(slug) : staff ? await ownedVenue(staff.userId) : null;
    if (!venue) return Response.json({ error: 'Il locale non è ancora disponibile.' }, { status: 404, headers: privateHeaders });
    const role = await venueRole(venue, staff?.userId);
    if (!venue.published && role === 'customer') return Response.json({ error: 'Il locale non è ancora disponibile.' }, { status: 404, headers: privateHeaders });
    if (ownerOnly && role !== 'owner') return Response.json({ error: 'Accedi come gestore del locale.' }, { status: 403, headers: privateHeaders });
    if (url.searchParams.get('area') === 'kitchen' && role === 'customer') return Response.json({ error: 'Accesso cucina non disponibile.', }, { status: 403, headers: privateHeaders });
    const user = role === 'customer' ? staff ?? await liveCustomer() : staff;
    const existingGuest = cookieValue(request.headers.get('cookie'), 'kebab_guest');
    const guest = existingGuest ?? Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('base64url');
    const scope: WorkspaceScope = { mode: 'live', ownerId: venue.ownerId, authenticated: Boolean(user), role, slug: venue.slug, user: user ?? { userId: `guest:${guest}`, email: '', displayName: 'Ospite', fullName: null }, guestUserId: role === 'customer' && user && existingGuest ? `guest:${existingGuest}` : undefined };
    if (role === 'customer' && request.method === 'GET' && url.pathname.endsWith('/studio')) {
      checkRate('tracking.customer', `${venue.slug}:${scope.user.userId}`, 120, 60_000);
      const connection = connectionKey(request);
      if (connection !== 'unavailable') checkRate('tracking.connection', `${venue.slug}:${connection}`, 900, 60_000);
    }
    const response = await withWorkspaceScope(scope, action);
    if (!existingGuest && !user) response.headers.append('Set-Cookie', `kebab_guest=${guest}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000${new URL(request.url).protocol === 'https:' ? '; Secure' : ''}`);
    if (!response.headers.has('Cache-Control')) response.headers.set('Cache-Control', privateHeaders['Cache-Control']);
    return response;
  } catch (error) { return Response.json({ error: error instanceof BusinessError && error.status < 500 ? error.message : 'Servizio temporaneamente non disponibile.' }, { status: error instanceof BusinessError ? error.status : 503, headers: privateHeaders }); }
}
