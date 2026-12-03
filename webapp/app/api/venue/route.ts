import { liveUser } from '../../../lib/live-auth';
import { createVenue, ownedVenue, publishVenue } from '../../../lib/venue-registry';
import { BusinessError } from '../../../lib/business-settings';
export const dynamic = 'force-dynamic';
export async function GET() { const user = await liveUser(); return user ? Response.json({ venue: await ownedVenue(user.userId) }, { headers: { 'Cache-Control': 'no-store' } }) : Response.json({ error: 'Accedi per continuare.' }, { status: 401 }); }
export async function POST(request: Request) {
  try {
    if (request.headers.get('origin') && request.headers.get('origin') !== new URL(request.url).origin) throw new BusinessError('Origine non autorizzata.', 403);
    const user = await liveUser(); if (!user) throw new BusinessError('Accedi per continuare.', 401);
    const raw = await request.text(); if (raw.length > 20000) throw new BusinessError('Richiesta troppo grande.', 413);
    const body = JSON.parse(raw);
    if (body.action === 'publish' && typeof body.published === 'boolean') { await publishVenue(user, body.published); return Response.json({ ok: true }); }
    return Response.json({ venue: await createVenue(user, body) });
  } catch (error) { return Response.json({ error: error instanceof BusinessError ? error.message : 'Operazione non riuscita.' }, { status: error instanceof BusinessError ? error.status : 503 }); }
}
