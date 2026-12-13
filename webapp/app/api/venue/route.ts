import { liveUser } from '../../../lib/live-auth';
import { createVenue, ownedVenue, publishVenue } from '../../../lib/venue-registry';
import { BusinessError } from '../../../lib/business-settings';
import { publicVenueLinks, tenantSlugFromHost } from '../../../lib/tenant-host';
import { headers } from 'next/headers';
import { kitchenAccounts, setKitchenAccount } from '../../../lib/venue-access';
import { privateHeaders, readJsonObject, requireSameOrigin } from '../../../lib/request-safety';
export const dynamic = 'force-dynamic';
export async function GET(request: Request) {
  const user=await liveUser();if(!user)return Response.json({error:'Accedi per continuare.'},{status:401});
  const incoming=await headers();const venue=await ownedVenue(user.userId);
  const host=incoming.get('host');const hostSlug=tenantSlugFromHost(host,process.env.REBITES_TENANT_DOMAIN);
  if(hostSlug && venue?.slug!==hostSlug)return Response.json({error:'Il locale non è disponibile a questo indirizzo.'},{status:404});
  if (new URL(request.url).searchParams.get('area') === 'staff') {
    if (!venue) return Response.json({ error: 'Locale non disponibile.' }, { status: 404, headers: privateHeaders });
    return Response.json({ accounts: await kitchenAccounts(venue), link: new URL(`/gestione?locale=${venue.slug}`, request.url).href }, { headers: privateHeaders });
  }
  const origin=process.env.APP_PUBLIC_URL || `${incoming.get('x-forwarded-proto')==='https'?'https':'http'}://${host || 'localhost'}`;
  return Response.json({venue,links:venue?publicVenueLinks(venue.slug,origin,process.env.REBITES_TENANT_DOMAIN):null},{headers:{'Cache-Control':'no-store'}});
}
export async function POST(request: Request) {
  try {
    requireSameOrigin(request);
    const user = await liveUser(); if (!user) throw new BusinessError('Accedi per continuare.', 401);
    const body = await readJsonObject(request, 20_000);
    const hostSlug=tenantSlugFromHost(request.headers.get('host') ?? new URL(request.url).host,process.env.REBITES_TENANT_DOMAIN);
    if(hostSlug){const current=await ownedVenue(user.userId);if((current&&current.slug!==hostSlug)||(!current&&body.slug!==hostSlug))throw new BusinessError('Il locale non è disponibile a questo indirizzo.',404);}
    if (body.action === 'publish' && typeof body.published === 'boolean') { await publishVenue(user, body.published); return Response.json({ ok: true }); }
    if (body.action === 'kitchen-access') {
      const current = await ownedVenue(user.userId);
      if (!current) throw new BusinessError('Locale non disponibile.', 404);
      return Response.json({ accounts: await setKitchenAccount(current, user.userId, body.accountId, body.enabled) }, { headers: privateHeaders });
    }
    return Response.json({ venue: await createVenue(user, body) });
  } catch (error) { return Response.json({ error: error instanceof BusinessError ? error.message : 'Operazione non riuscita.' }, { status: error instanceof BusinessError ? error.status : 503 }); }
}
