import { liveUser } from '../../../lib/live-auth';
import { workspaceScope } from '../../../lib/workspace-scope';
import { BusinessError } from '../../../lib/business-settings';
import { commercialInfo, submitMerchant } from '../../../lib/referral-service';
export const dynamic = 'force-dynamic';
function response(body: unknown, status = 200) { return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } }); }
const user = () => workspaceScope()?.mode === 'demo' ? Promise.resolve(workspaceScope()!.user) : liveUser();
export async function GET(request: Request) {
  try { return response(await commercialInfo(await user(), new URL(request.url).searchParams.get('invito'))); }
  catch (error) { return response({ error: error instanceof BusinessError ? error.message : 'Servizio non disponibile.' }, error instanceof BusinessError ? error.status : 503); }
}
export async function POST(request: Request) {
  try {
    const origin = request.headers.get('origin');
    const allowed = [new URL(request.url).origin, process.env.PLATFORM_SITE_ORIGIN].filter(Boolean);
    if (origin && !allowed.includes(origin)) return response({ error: 'Origine non autorizzata.' }, 403);
    const raw = await request.text();
    if (raw.length > 12000) throw new BusinessError('Richiesta troppo grande.', 413);
    const body = JSON.parse(raw);
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw new BusinessError('Richiesta non valida.');
    return response(await submitMerchant(await user(), body));
  } catch (error) { return response({ error: error instanceof BusinessError ? error.message : 'Richiesta non riuscita. Riprova.' }, error instanceof BusinessError ? error.status : error instanceof SyntaxError ? 400 : 503); }
}
