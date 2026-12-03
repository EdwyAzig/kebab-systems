import { headers } from 'next/headers';
import { withWorkspaceScope, workspaceScope } from './workspace-scope';
import { readRecord, writeRecord } from './platform-store';
import { BusinessError } from './business-settings';
import { demoSession, rotateDemoSession, type DemoSession } from './demo-session';

export const demoSessionCookie = 'kebab_demo_session';
export async function withDemo(action: () => Response | Promise<Response>): Promise<Response> {
  const incoming = await headers();
  const saved = incoming.get('cookie')?.split(';').map(part => part.trim()).find(part => part.startsWith(`${demoSessionCookie}=`))?.slice(demoSessionCookie.length + 1);
  const id = saved && /^[a-f0-9]{64}$/.test(saved) ? saved : crypto.randomUUID().replaceAll('-', '') + crypto.randomUUID().replaceAll('-', '');
  const digest = Buffer.from(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(id))).toString('hex');
  const user = { userId: `demo-person:${digest}`, email: 'demo@example.invalid', displayName: 'Ospite demo', fullName: null };
  return withWorkspaceScope({ mode: 'demo', ownerId: user.userId, user, authenticated: false, role: 'owner' }, async () => {
    try {
      let session: DemoSession | undefined;
      for (let attempt = 0; attempt < 4; attempt++) {
        const stored = await readRecord<DemoSession>('demo-session', user.userId, user.userId);
        session = demoSession(stored?.value);
        if (stored?.value.generation === session.generation) break;
        try { await writeRecord('demo-session', user.userId, user.userId, session, stored?.version ?? 0); break; }
        catch (error) { if (!(error instanceof BusinessError) || error.status !== 409 || attempt === 3) throw error; }
      }
      if (!session) throw new Error('Demo session unavailable');
      const ownerId = `sandbox:${digest}:${session.generation}`;
      const expected = incoming.get('x-demo-workspace');
      if (expected && expected !== ownerId) return Response.json({ error: 'La demo è stata ripristinata. Ricarica prima di continuare.' }, { status: 409, headers: { 'Cache-Control': 'no-store' } });
      const response = await withWorkspaceScope({ mode: 'demo', ownerId, user, authenticated: false, role: 'owner' }, action);
      if (saved !== id) response.headers.append('Set-Cookie', `${demoSessionCookie}=${id}; Path=/; HttpOnly; SameSite=Lax; Max-Age=604800${incoming.get('x-forwarded-proto') === 'https' || incoming.get('origin')?.startsWith('https:') ? '; Secure' : ''}`);
      response.headers.set('Cache-Control', 'no-store');
      return response;
    } catch { return Response.json({ error: 'La demo non è disponibile. Riprova tra poco.' }, { status: 503, headers: { 'Cache-Control': 'no-store' } }); }
  });
}

export async function resetDemo() {
  const scope = workspaceScope();
  if (scope?.mode !== 'demo') throw new BusinessError('Il ripristino è disponibile solo nella demo.', 403);
  const stored = await readRecord<DemoSession>('demo-session', scope.user.userId, scope.user.userId);
  if (!stored) throw new BusinessError('Ricarica la demo e riprova.', 409);
  const next = rotateDemoSession();
  await writeRecord('demo-session', scope.user.userId, scope.user.userId, next, stored.version);
  return next;
}
