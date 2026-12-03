import { BusinessError } from './business-settings';
import { useBlobPersistence, useSupabasePersistence } from './runtime';

export type PlatformRecord<T> = { id: string; namespace: string; ownerId: string; value: T; version: number };
async function blobs() { const { getStore } = await import('@netlify/blobs'); return getStore({ name: 'platform-records', consistency: 'strong' }); }
function key(namespace: string, id: string) { return `${namespace}/${encodeURIComponent(id)}`; }
export async function readRecord<T>(namespace: string, id: string, ownerId: string): Promise<PlatformRecord<T> | null> {
  if (useBlobPersistence()) {
    const stored = await (await blobs()).get(key(namespace, id), { type: 'json' }) as PlatformRecord<T> | null;
    if (!stored || stored.ownerId !== ownerId) return null;
    return stored;
  }
  if (useSupabasePersistence()) {
    const { getSupabase } = await import('../db/supabase');
    const { data, error } = await getSupabase().from('platform_records').select('*').eq('id', key(namespace, id)).eq('namespace', namespace).eq('owner_id', ownerId).maybeSingle();
    if (error) throw new BusinessError(error.message || 'Record piattaforma non leggibile.', 503);
    return data ? { id, namespace, ownerId, value: JSON.parse(data.payload) as T, version: data.version } : null;
  }
  const [{ getDb }, { platformRecords }, { eq, and }] = await Promise.all([import('../db/d1'), import('../db/schema'), import('drizzle-orm')]);
  const row = (await getDb().select().from(platformRecords).where(and(eq(platformRecords.id, key(namespace, id)), eq(platformRecords.namespace, namespace), eq(platformRecords.ownerId, ownerId))).limit(1))[0];
  return row ? { id, namespace, ownerId, value: JSON.parse(row.payload) as T, version: row.version } : null;
}
export async function writeRecord<T>(namespace: string, id: string, ownerId: string, value: T, previousVersion = 0): Promise<PlatformRecord<T>> {
  const record = { id, namespace, ownerId, value, version: previousVersion + 1 };
  if (useBlobPersistence()) {
    const store = await blobs();
    const snapshot = await store.getWithMetadata(key(namespace, id), { type: 'json' });
    const current = snapshot?.data as PlatformRecord<T> | undefined;
    if ((current && current.ownerId !== ownerId) || (current?.version ?? 0) !== previousVersion || (current && !snapshot?.etag)) throw new BusinessError('Dati aggiornati da un’altra sessione. Riprova.', 409);
    const written = await store.setJSON(key(namespace, id), record, current ? { onlyIfMatch: snapshot!.etag } : { onlyIfNew: true });
    if (!written.modified) throw new BusinessError('Dati aggiornati da un’altra sessione. Riprova.', 409);
    return record;
  }
  if (useSupabasePersistence()) {
    const { getSupabase } = await import('../db/supabase');
    const row = { id: key(namespace, id), namespace, owner_id: ownerId, payload: JSON.stringify(value), version: previousVersion + 1, updated_at: new Date().toISOString() };
    if (previousVersion === 0) {
      const { data, error } = await getSupabase().from('platform_records').insert(row).select('id');
      if (error || !data?.length) throw new BusinessError(error?.message || 'Dati aggiornati da un’altra sessione. Riprova.', 409);
    } else {
      const { data, error } = await getSupabase().from('platform_records').update({
        payload: row.payload,
        version: row.version,
        updated_at: row.updated_at,
      }).eq('id', row.id).eq('owner_id', ownerId).eq('version', previousVersion).select('id');
      if (error || !data?.length) throw new BusinessError(error?.message || 'Dati aggiornati da un’altra sessione. Riprova.', 409);
    }
    return record;
  }
  const [{ getDb }, { platformRecords }, { eq, and }] = await Promise.all([import('../db/d1'), import('../db/schema'), import('drizzle-orm')]);
  const db = getDb();
  const row = { id: key(namespace, id), namespace, ownerId, payload: JSON.stringify(value), version: previousVersion + 1, updatedAt: new Date().toISOString() };
  const changed = previousVersion === 0
    ? await db.insert(platformRecords).values(row).onConflictDoNothing().returning({ id: platformRecords.id })
    : await db.update(platformRecords).set({ payload: row.payload, version: row.version, updatedAt: row.updatedAt }).where(and(eq(platformRecords.id, row.id), eq(platformRecords.ownerId, ownerId), eq(platformRecords.version, previousVersion))).returning({ id: platformRecords.id });
  if (!changed.length) throw new BusinessError('Dati aggiornati da un’altra sessione. Riprova.', 409);
  return record;
}
