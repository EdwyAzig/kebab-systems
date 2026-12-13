import { BusinessError } from './business-settings';

export const privateHeaders = { 'Cache-Control': 'private, no-store' };

export function requireSameOrigin(request: Request) {
  if (request.headers.get('origin') !== new URL(request.url).origin) {
    throw new BusinessError('Origine non autorizzata.', 403);
  }
}

export async function boundedBody(request: Request, maximum: number) {
  if (Number(request.headers.get('content-length')) > maximum) throw new BusinessError('Richiesta troppo grande.', 413);
  const reader = request.body?.getReader();
  if (!reader) return new Uint8Array();
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > maximum) {
        await reader.cancel().catch(() => undefined);
        throw new BusinessError('Richiesta troppo grande.', 413);
      }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const result = new Uint8Array(length);
  let index = 0;
  for (const chunk of chunks) { result.set(chunk, index); index += chunk.byteLength; }
  return result;
}

export async function readJsonObject(request: Request, maximum: number): Promise<Record<string, unknown>> {
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type') ?? '')) throw new BusinessError('Formato della richiesta non valido.', 415);
  let body: unknown;
  try { body = JSON.parse(new TextDecoder().decode(await boundedBody(request, maximum))); }
  catch (error) { if (error instanceof BusinessError) throw error; throw new BusinessError('Richiesta non valida.'); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new BusinessError('Richiesta non valida.');
  return body as Record<string, unknown>;
}
