let demoWorkspaceId = '';
export function setDemoWorkspaceId(value: string) { demoWorkspaceId = value; }
export function demoRequestHeaders(): Record<string, string> {
  return typeof window !== 'undefined' && /^\/demo(?:\/|$)/.test(window.location.pathname) && demoWorkspaceId ? { 'X-Demo-Workspace': demoWorkspaceId } : {};
}
export function apiUrl(resource: string, query: Record<string, string> = {}) {
  const path = typeof window === 'undefined' ? '' : window.location.pathname;
  const match = path.match(/^\/locale\/([a-z0-9-]+)(?:\/|$)/);
  const live = Boolean(match) || path === '/gestione' || path.startsWith('/gestione/');
  const demo = path === '/demo' || path.startsWith('/demo/');
  const params = new URLSearchParams(query);
  if (match) params.set('venue', match[1]);
  else if (path === '/gestione' && typeof window !== 'undefined') {
    const slug = new URLSearchParams(window.location.search).get('locale');
    if (slug) params.set('venue', slug);
  }
  const suffix = params.toString();
  return `/api/${live ? 'live/' : demo ? 'demo/' : ''}${resource}${suffix ? `?${suffix}` : ''}`;
}
