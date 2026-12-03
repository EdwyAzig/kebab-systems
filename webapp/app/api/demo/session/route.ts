import { withDemo, resetDemo } from '../../../../lib/demo-context';
import { workspaceScope } from '../../../../lib/workspace-scope';
import { BusinessError } from '../../../../lib/business-settings';
export const dynamic = 'force-dynamic';
export function GET() { return withDemo(() => Response.json({ workspaceId: workspaceScope()!.ownerId, lifetimeHours: 24 })); }
export function POST(request: Request) {
  return withDemo(async () => {
    try {
      if (request.headers.get('origin') !== new URL(request.url).origin) return Response.json({ error: 'Origine non autorizzata.' }, { status: 403 });
      const raw = await request.text();
      if (raw.length > 200 || JSON.parse(raw).action !== 'reset') return Response.json({ error: 'Operazione non valida.' }, { status: 400 });
      await resetDemo();
      return Response.json({ ok: true });
    } catch (error) { return Response.json({ error: error instanceof BusinessError ? error.message : 'Ripristino non riuscito.' }, { status: error instanceof BusinessError ? error.status : 400 }); }
  });
}
