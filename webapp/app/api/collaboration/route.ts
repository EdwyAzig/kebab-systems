import { liveUser } from '../../../lib/live-auth';
import { collaboratorSummary, publicCollaborationSummary, inviteAsCollaborator, recordCollaborationVisit, saveCollaborator } from '../../../lib/collaboration';
import { BusinessError } from '../../../lib/business-settings';
export const dynamic = 'force-dynamic';
const response = (data: unknown, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
export async function GET() {
  try {
    const user = await liveUser();
    if (!user) return response(await publicCollaborationSummary());
    return response(await collaboratorSummary(user));
  } catch { return response({ error: 'Il profilo collaboratore non è disponibile. La demo resta utilizzabile.' }, 503); }
}
export async function POST(request: Request) {
  try {
    if (request.headers.get('origin') !== new URL(request.url).origin) return response({ error: 'Origine non autorizzata.' }, 403);
    const user = await liveUser();
    if (!user) throw new BusinessError('Accedi con email verificata per conservare le segnalazioni.', 401);
    const raw = await request.text(); if (raw.length > 5000) throw new BusinessError('Richiesta troppo grande.', 413);
    const body = JSON.parse(raw);
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw new BusinessError('Richiesta non valida.');
    if (body.action === 'profile') { await saveCollaborator(user, body.name); return response({ ok: true }); }
    if (body.action === 'referral') return response({ referral: await inviteAsCollaborator(user, body) });
    if (body.action === 'visit') return response(await recordCollaborationVisit(user,body));
    throw new BusinessError('Operazione non valida.');
  } catch (error) { return response({ error: error instanceof BusinessError ? error.message : 'Operazione non riuscita. Riprova.' }, error instanceof BusinessError ? error.status : error instanceof SyntaxError ? 400 : 503); }
}
