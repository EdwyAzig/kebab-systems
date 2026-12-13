import { createClient, type Session, type SupabaseClientOptions, type User } from '@supabase/supabase-js';
import { headers } from 'next/headers';
import { BusinessError } from './business-settings';
import { readVersionedSecret, writeSecret } from './server-vault';
import type { ChatGPTUser } from '../app/chatgpt-auth';
import { requireLiveEnvironment } from './runtime';

export const sessionCookie = 'kebab_session';
export const customerSessionCookie = 'kebab_customer_session';
export function authClient(options?: SupabaseClientOptions<'public'>['auth']) {
  requireLiveEnvironment();
  const url = process.env.SUPABASE_URL?.trim(); const key = process.env.SUPABASE_ANON_KEY?.trim();
  if (!url || !key) throw new BusinessError('L’accesso è in preparazione. Puoi provare la demo.', 503);
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, ...options } });
}
export function cookieValue(source: string | null, name: string) {
  const value = source?.split(';').map(part => part.trim()).find(part => part.startsWith(`${name}=`))?.slice(name.length + 1);
  return value && /^[A-Za-z0-9_-]{20,128}$/.test(value) ? value : null;
}
async function digest(value: string) { return Buffer.from(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))).toString('hex'); }
type SessionPurpose = 'staff' | 'customer';
type SavedSession = { session: Session | null; expiresAt: number; purpose?: SessionPurpose };
export async function createLoginSession(session: Session, purpose: SessionPurpose = 'staff') {
  const token = Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('base64url');
  await writeSecret('authentication', await digest(token), { session, purpose, expiresAt: Date.now() + 30 * 86400000 });
  return token;
}
export async function revokeLoginSession(token: string | null, purpose: SessionPurpose = 'staff') {
  if (!token) return;
  const key = await digest(token);
  for (let attempt = 0; attempt < 3; attempt++) {
    const saved = await readVersionedSecret<SavedSession>('authentication', key);
    if (!saved?.value.session || (saved.value.purpose ?? 'staff') !== purpose) return;
    try { await writeSecret('authentication', key, { session: null, expiresAt: 0 }, saved.version); return; }
    catch (error) { if (!(error instanceof BusinessError) || error.status !== 409 || attempt === 2) throw error; }
  }
}
export async function activeLogin(purpose: SessionPurpose = 'staff') {
  requireLiveEnvironment();
  const token = cookieValue((await headers()).get('cookie'), purpose === 'customer' ? customerSessionCookie : sessionCookie);
  if (!token) return null;
  const key = await digest(token);
  const record = await readVersionedSecret<SavedSession>('authentication', key);
  const saved = record?.value;
  if (!record || !saved?.session || (saved.purpose ?? 'staff') !== purpose || saved.expiresAt <= Date.now()) return null;
  const client = authClient(); let session = saved.session;
  if ((session.expires_at ?? 0) * 1000 < Date.now() + 60000) {
    const refreshed = await client.auth.refreshSession({ refresh_token: session.refresh_token });
    if (refreshed.error || !refreshed.data.session) return null;
    session = refreshed.data.session;
    try { await writeSecret('authentication', key, { ...saved, session }, record.version); }
    catch (error) {
      if (!(error instanceof BusinessError) || error.status !== 409) throw error;
      const current = (await readVersionedSecret<SavedSession>('authentication', key))?.value;
      if (!current?.session || (current.purpose ?? 'staff') !== purpose || current.expiresAt <= Date.now()) return null;
      session = current.session;
    }
  }
  const { data, error } = await client.auth.getUser(session.access_token);
  if (error || !data.user?.email_confirmed_at) return null;
  return { session, user: publicUser(data.user, session.access_token, purpose) };
}
export async function liveUser(): Promise<ChatGPTUser | null> { return (await activeLogin())?.user ?? null; }
export async function liveCustomer(): Promise<ChatGPTUser | null> { return (await activeLogin('customer'))?.user ?? null; }
function publicUser(user: User, validatedToken: string, purpose: SessionPurpose): ChatGPTUser {
  let assuranceLevel: ChatGPTUser['assuranceLevel'] = 'aal1';
  try { if (JSON.parse(Buffer.from(validatedToken.split('.')[1], 'base64url').toString('utf8')).aal === 'aal2') assuranceLevel = 'aal2'; } catch { /* L’assenza di un livello valido non concede accesso amministrativo. */ }
  return { userId: user.id, email: user.email ?? '', fullName: null, displayName: user.email?.split('@')[0] ?? 'Cliente', assuranceLevel, canProvisionVenue: purpose === 'staff' && user.app_metadata?.rebites_staff === true };
}
export function isPlatformAdmin(user: ChatGPTUser | null | undefined) {
  return Boolean(user && process.env.PLATFORM_ADMIN_USER_ID && user.userId === process.env.PLATFORM_ADMIN_USER_ID && user.assuranceLevel === 'aal2');
}
export function loginCookie(token: string, request: Request, clear = false, purpose: SessionPurpose = 'staff') {
  const name = purpose === 'customer' ? customerSessionCookie : sessionCookie;
  return `${name}=${clear ? '' : token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${clear ? 0 : 30 * 86400}${new URL(request.url).protocol === 'https:' ? '; Secure' : ''}`;
}
