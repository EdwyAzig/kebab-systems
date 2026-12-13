import { withDemo } from '../../../lib/demo-context';
import { workspaceOwner, workspaceScope } from '../../../lib/workspace-scope';
import { getChatGPTUser } from '../../chatgpt-auth';
import { getPhoto, putPhoto } from '../../../lib/photo-store';
import { maxPhotoBytes, photoContentType } from '../../../lib/photo-validation';
import { boundedBody } from '../../../lib/request-safety';
import { BusinessError, businessSettings } from '../../../lib/business-settings';
import { catalogProducts, configuredProduct } from '../../../lib/catalog';
import { loadSettings } from '../../../lib/store';

export const dynamic = 'force-dynamic';

export async function GET(request: Request): Promise<Response> {
  if (!workspaceScope()) return withDemo(() => GET(request));
  const user = await getChatGPTUser();
  if (!user) return new Response('Non autorizzato', { status: 401 });
  const id = new URL(request.url).searchParams.get('id') ?? '';
  if (!/^upload-[a-f0-9-]{36}$/.test(id)) return new Response('Foto non trovata', { status: 404 });
  const scope = workspaceScope()!;
  const publicCatalog = scope.mode === 'live' && scope.role === 'customer';
  if (publicCatalog) {
    const settings = await loadSettings(scope.ownerId);
    const { logoId, coverId } = businessSettings(settings).identity;
    const referenced = [logoId, coverId].includes(id) || catalogProducts(settings).some(({ id: productId }) => {
      const product = configuredProduct(settings, productId);
      return settings.products[productId]?.enabled && (product?.photoId === id || (product?.menuPhoto && Object.values(product.menuPhoto).includes(id)) || product?.optionGroups.some(group => group.enabled !== false && group.options.some(option => option.enabled !== false && option.photoId === id)));
    });
    if (!referenced) return new Response('Foto non trovata', { status: 404, headers: { 'Cache-Control': 'no-store' } });
  }
  const item = await getPhoto(workspaceOwner(user.userId), id);
  if (!item) return new Response('Foto non trovata', { status: 404 });
  return new Response(item.body as BodyInit, {
    headers: {
      'Content-Type': item.contentType,
      'Cache-Control': publicCatalog ? 'private, max-age=300' : 'private, no-store',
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
  let data: Uint8Array;
  try { data = await boundedBody(request, maxPhotoBytes); }
  catch (error) { if (error instanceof BusinessError) return Response.json({ error: 'Usa una foto fino a 5 MB.' }, { status: error.status }); throw error; }
  const contentType = photoContentType(data);
  if (!contentType) return Response.json({ error: 'Scegli un file JPG, PNG o WebP valido.' }, { status: 400 });
  const id = `upload-${crypto.randomUUID()}`;
  const saved = await putPhoto(workspaceOwner(user.userId), id, data, contentType);
  if (!saved) return Response.json({ error: 'Archivio foto non disponibile.' }, { status: 503 });
  return Response.json({ id }, { headers: { 'Cache-Control': 'no-store' } });
}
