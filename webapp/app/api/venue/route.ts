import { liveUser } from '../../../lib/live-auth';
import { createVenue, ownedVenue, publishVenue } from '../../../lib/venue-registry';
import { BusinessError } from '../../../lib/business-settings';
import { publicVenueLinks, tenantSlugFromHost } from '../../../lib/tenant-host';
import { headers } from 'next/headers';
export const dynamic = 'force-dynamic';
export async function GET() {
  const user=await liveUser();if(!user)return Response.json({error:'Accedi per continuare.'},{status:401});
  const incoming=await headers();const venue=await ownedVenue(user.userId);
  const host=incoming.get('host');const hostSlug=tenantSlugFromHost(host,process.env.REBITES_TENANT_DOMAIN);
  if(hostSlug && venue?.slug!==hostSlug)return Response.json({error:'Il locale non è disponibile a questo indirizzo.'},{status:404});
  const origin=process.env.APP_PUBLIC_URL || `${incoming.get('x-forwarded-proto')==='https'?'https':'http'}://${host || 'localhost'}`;
  return Response.json({venue,links:venue?publicVenueLinks(venue.slug,origin,process.env.REBITES_TENANT_DOMAIN):null},{headers:{'Cache-Control':'no-store'}});
}
export async function POST(request: Request) {
  try {
    if (request.headers.get('origin') && request.headers.get('origin') !== new URL(request.url).origin) throw new BusinessError('Origine non autorizzata.', 403);
    const user = await liveUser(); if (!user) throw new BusinessError('Accedi per continuare.', 401);
    const raw = await request.text(); if (raw.length > 20000) throw new BusinessError('Richiesta troppo grande.', 413);
    const body = JSON.parse(raw);
    const hostSlug=tenantSlugFromHost(request.headers.get('host') ?? new URL(request.url).host,process.env.REBITES_TENANT_DOMAIN);
    if(hostSlug){const current=await ownedVenue(user.userId);if((current&&current.slug!==hostSlug)||(!current&&body.slug!==hostSlug))throw new BusinessError('Il locale non è disponibile a questo indirizzo.',404);}
    if (body.action === 'publish' && typeof body.published === 'boolean') { await publishVenue(user, body.published); return Response.json({ ok: true }); }
    return Response.json({ venue: await createVenue(user, body) });
  } catch (error) { return Response.json({ error: error instanceof BusinessError ? error.message : 'Operazione non riuscita.' }, { status: error instanceof BusinessError ? error.status : 503 }); }
}
