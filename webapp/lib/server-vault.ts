import { BusinessError } from './business-settings';
import { readRecord, writeRecord } from './platform-store';

type Envelope = { iv: string; payload: string };
const bytesToBase64 = (bytes: Uint8Array) => Buffer.from(bytes).toString('base64');
export async function seal(value: unknown): Promise<Envelope> {
  const raw = process.env.PLATFORM_VAULT_KEY;
  if (!raw || Buffer.from(raw, 'base64').length !== 32) throw new BusinessError('La piattaforma deve completare la configurazione sicura.', 503);
  const key = await crypto.subtle.importKey('raw', Buffer.from(raw, 'base64'), 'AES-GCM', false, ['encrypt']);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(value)));
  return { iv: bytesToBase64(iv), payload: bytesToBase64(new Uint8Array(encrypted)) };
}
export async function unseal<T>(value: Envelope): Promise<T> {
  const raw = process.env.PLATFORM_VAULT_KEY;
  if (!raw) throw new BusinessError('Configurazione sicura non disponibile.', 503);
  const key = await crypto.subtle.importKey('raw', Buffer.from(raw, 'base64'), 'AES-GCM', false, ['decrypt']);
  const decrypted = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: Buffer.from(value.iv, 'base64') }, key, Buffer.from(value.payload, 'base64'));
  return JSON.parse(new TextDecoder().decode(decrypted)) as T;
}
export async function readSecret<T>(ownerId: string, id: string) {
  return (await readVersionedSecret<T>(ownerId, id))?.value ?? null;
}
export async function readVersionedSecret<T>(ownerId: string, id: string) {
  const record = await readRecord<Envelope>('vault', `${ownerId}:${id}`, ownerId);
  return record ? { value: await unseal<T>(record.value), version: record.version } : null;
}
export async function writeSecret(ownerId: string, id: string, value: unknown, version?: number) {
  const expected = version ?? (await readRecord<Envelope>('vault', `${ownerId}:${id}`, ownerId))?.version ?? 0;
  await writeRecord('vault', `${ownerId}:${id}`, ownerId, await seal(value), expected);
}
