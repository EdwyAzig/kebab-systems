import { boundedBody, privateHeaders } from '../../../../lib/request-safety';
import { checkRate, connectionKey } from '../../../../lib/request-rate';
import { reportOperations } from '../../../../lib/operations-events';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    checkRate('csp-report', connectionKey(request), 90, 60_000);
    if (!request.headers.get('content-type')?.startsWith('application/csp-report')) return new Response(null, { status: 415, headers: privateHeaders });
    const body = JSON.parse(new TextDecoder().decode(await boundedBody(request, 8192)));
    if (!body?.['csp-report'] || typeof body['csp-report']['effective-directive'] !== 'string') return new Response(null, { status: 400, headers: privateHeaders });
    // I report del browser possono contenere URL, query, script e dati dell’utente.
    reportOperations('csp_violation', 204);
    return new Response(null, { status: 204, headers: privateHeaders });
  } catch (error) { return new Response(null, { status: error instanceof Error && 'status' in error ? Number(error.status) : 400, headers: privateHeaders }); }
}
