export const DEMO_LIFETIME_MS = 24 * 60 * 60 * 1000;
export type DemoSession = { generation: string; startedAt: number; expiresAt: number };
export function rotateDemoSession(now = Date.now()): DemoSession {
  return { generation: crypto.randomUUID(), startedAt: now, expiresAt: now + DEMO_LIFETIME_MS };
}
export function demoSession(saved?: DemoSession | null, now = Date.now()): DemoSession {
  if (saved && /^[a-f\d-]{36}$/.test(saved.generation) && saved.expiresAt > now && saved.startedAt <= now) return saved;
  return rotateDemoSession(now);
}
export function demoLink(origin: string, inviteToken?: string) {
  const url = new URL('/demo', origin);
  if (inviteToken && /^[a-f\d]{64}$/.test(inviteToken)) url.searchParams.set('invito', inviteToken);
  return url.href;
}
