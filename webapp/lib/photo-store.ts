import { isNetlifyHost, useBlobPersistence } from './runtime';
import { liveWorkspace } from './workspace-scope';

export type StoredPhoto = {
  body: ReadableStream | ArrayBuffer | Uint8Array | Blob | string;
  contentType: string;
};

async function netlifyPhotos() {
  const { getStore } = await import('@netlify/blobs');
  const stage = process.env.REBITES_DATA_ENV === 'staging' ? process.env.REBITES_STAGING_PROJECT_REF : undefined;
  return getStore(liveWorkspace() ? stage ? `staging-menu-photos-${stage}` : 'live-menu-photos' : 'menu-photos');
}

export async function getPhoto(ownerId: string, id: string): Promise<StoredPhoto | null> {
  if (isNetlifyHost() || useBlobPersistence()) {
    const store = await netlifyPhotos();
    const result = await store.getWithMetadata(`${ownerId}/${id}`, { type: 'arrayBuffer' });
    if (!result) return null;
    const contentType =
      typeof result.metadata?.contentType === 'string' ? result.metadata.contentType : 'image/jpeg';
    return { body: result.data, contentType };
  }

  const { env } = await import('cloudflare:workers');
  const item = await env.BUCKET?.get(`${ownerId}/${id}`);
  if (!item) return null;
  return {
    body: item.body,
    contentType: item.httpMetadata?.contentType ?? 'image/jpeg',
  };
}

export async function putPhoto(
  ownerId: string,
  id: string,
  data: Uint8Array,
  contentType: string,
): Promise<boolean> {
  if (isNetlifyHost() || useBlobPersistence()) {
    const store = await netlifyPhotos();
    const copy = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer;
    await store.set(`${ownerId}/${id}`, copy, { metadata: { contentType } });
    return true;
  }

  const { env } = await import('cloudflare:workers');
  if (!env.BUCKET) return false;
  await env.BUCKET.put(`${ownerId}/${id}`, data, { httpMetadata: { contentType } });
  return true;
}
