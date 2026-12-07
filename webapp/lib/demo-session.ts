export const DEMO_LIFETIME_MS = 24 * 60 * 60 * 1000;
export type DemoSession = { generation: string; startedAt: number; expiresAt: number };
export function rotateDemoSession(now = Date.now()): DemoSession {
  return { generation: crypto.randomUUID(), startedAt: now, expiresAt: now + DEMO_LIFETIME_MS };
}
export function demoSession(saved?: DemoSession | null, now = Date.now()): DemoSession {
  if (saved && /^[a-f\d-]{36}$/.test(saved.generation) && saved.expiresAt > now && saved.startedAt <= now) return saved;
  return rotateDemoSession(now);
}
export function configuredDemoPublicUrl(value?: string) {
  if(!value?.trim())return undefined;
  const url=new URL(value.trim());
  const local=['localhost','127.0.0.1','[::1]'].includes(url.hostname);
  if((url.protocol!=='https:'&&!(local&&url.protocol==='http:'))||url.username||url.password||url.search||url.hash||!['/demo','/rebites/demo'].includes(url.pathname))throw new Error('URL pubblico della demo non valido.');
  return url.href;
}
export function demoLink(origin: string, inviteToken?: string, publicUrl?: string) {
  const url = new URL(configuredDemoPublicUrl(publicUrl) ?? new URL('/demo', origin).href);
  if (inviteToken && /^[a-f\d]{64}$/.test(inviteToken)) url.searchParams.set('invito', inviteToken);
  return url.href;
}
