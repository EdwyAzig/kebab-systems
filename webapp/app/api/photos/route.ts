import { withDemo } from '../../../lib/demo-context';
import { workspaceOwner, workspaceScope } from '../../../lib/workspace-scope';
import { getChatGPTUser } from '../../chatgpt-auth';
import { getPhoto, putPhoto } from '../../../lib/photo-store';

export const dynamic = 'force-dynamic';

export async function GET(request: Request): Promise<Response> {
  if (!workspaceScope()) return withDemo(() => GET(request));
  const user = await getChatGPTUser();
  if (!user) return new Response('Non autorizzato', { status: 401 });
  const id = new URL(request.url).searchParams.get('id') ?? '';
  if (!/^upload-[a-f0-9-]{36}$/.test(id)) return new Response('Foto non trovata', { status: 404 });
  const item = await getPhoto(workspaceOwner(user.userId), id);
  if (!item) return new Response('Foto non trovata', { status: 404 });
  return new Response(item.body as BodyInit, {
    headers: {
      'Content-Type': item.contentType,
      'Cache-Control': 'private, max-age=3600',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

export async function POST(request: Request): Promise<Response> {
  if (!workspaceScope()) return withDemo(() => POST(request));
  const user = await getChatGPTUser();
  if (!user) return Response.json({ error: 'Accedi per caricare una foto.' }, { status: 401 });
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) return Response.json({ error: 'Origine non autorizzata.' }, { status: 403 });
  if (Number(request.headers.get('content-length') ?? 0) > 5 * 1024 * 1024) {
    return Response.json({ error: 'Usa una foto fino a 5 MB.' }, { status: 413 });
  }
  const data = new Uint8Array(await request.arrayBuffer());
  if (data.length < 12 || data.length > 5 * 1024 * 1024) {
    return Response.json({ error: 'Usa una foto fino a 5 MB.' }, { status: 400 });
  }
  const png = data[0] === 137 && data[1] === 80 && data[2] === 78 && data[3] === 71;
  const jpeg = data[0] === 255 && data[1] === 216 && data[2] === 255;
  const webp = String.fromCharCode(...data.slice(0, 4)) === 'RIFF' && String.fromCharCode(...data.slice(8, 12)) === 'WEBP';
  if (!png && !jpeg && !webp) return Response.json({ error: 'Scegli un file JPG, PNG o WebP.' }, { status: 400 });
  const contentType = png ? 'image/png' : jpeg ? 'image/jpeg' : 'image/webp';
  const id = `upload-${crypto.randomUUID()}`;
  const saved = await putPhoto(workspaceOwner(user.userId), id, data, contentType);
  if (!saved) return Response.json({ error: 'Archivio foto non disponibile.' }, { status: 503 });
  return Response.json({ id }, { headers: { 'Cache-Control': 'no-store' } });
}
