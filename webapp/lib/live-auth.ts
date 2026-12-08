import { createClient, type Session, type SupabaseClientOptions, type User } from '@supabase/supabase-js';
import { headers } from 'next/headers';
import { BusinessError } from './business-settings';
import { readSecret, writeSecret } from './server-vault';
import type { ChatGPTUser } from '../app/chatgpt-auth';

export const sessionCookie = 'kebab_session';
export function authClient(options?: SupabaseClientOptions<'public'>['auth']) {
  const url = process.env.SUPABASE_URL?.trim(); const key = process.env.SUPABASE_ANON_KEY?.trim();
  if (!url || !key) throw new BusinessError('L’accesso è in preparazione. Puoi provare la demo.', 503);
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, ...options } });
}
export function cookieValue(source: string | null, name: string) {
  const value = source?.split(';').map(part => part.trim()).find(part => part.startsWith(`${name}=`))?.slice(name.length + 1);
  return value && /^[A-Za-z0-9_-]{20,128}$/.test(value) ? value : null;
}
async function digest(value: string) { return Buffer.from(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))).toString('hex'); }
type SavedSession = { session: Session | null; expiresAt: number };
export async function createLoginSession(session: Session) {
  const token = Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('base64url');
  await writeSecret('authentication', await digest(token), { session, expiresAt: Date.now() + 30 * 86400000 });
  return token;
}
export async function revokeLoginSession(token: string | null) { if (token) await writeSecret('authentication', await digest(token), { session: null, expiresAt: 0 }); }
export async function liveUser(): Promise<ChatGPTUser | null> {
  const token = cookieValue((await headers()).get('cookie'), sessionCookie);
  if (!token) return null;
  const saved = await readSecret<SavedSession>('authentication', await digest(token));
  if (!saved?.session || saved.expiresAt <= Date.now()) return null;
  const client = authClient(); let session = saved.session;
  if ((session.expires_at ?? 0) * 1000 < Date.now() + 60000) {
    const refreshed = await client.auth.refreshSession({ refresh_token: session.refresh_token });
    if (refreshed.error || !refreshed.data.session) return null;
    session = refreshed.data.session;
    try { await writeSecret('authentication', await digest(token), { ...saved, session }); } catch { /* Una richiesta concorrente può avere già salvato la stessa rotazione. */ }
  }
  const { data, error } = await client.auth.getUser(session.access_token);
  if (error || !data.user?.email_confirmed_at) return null;
  return publicUser(data.user);
}
function publicUser(user: User): ChatGPTUser { return { userId: user.id, email: user.email ?? '', fullName: null, displayName: user.email?.split('@')[0] ?? 'Cliente' }; }
export function loginCookie(token: string, request: Request, clear = false) { return `${sessionCookie}=${clear ? '' : token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${clear ? 0 : 30 * 86400}${new URL(request.url).protocol === 'https:' ? '; Secure' : ''}`; }
