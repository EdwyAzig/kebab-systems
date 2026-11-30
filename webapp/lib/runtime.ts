/** Hosting runtime helpers — Netlify public demo vs Cloudflare Sites. */

export function isNetlifyHost() {
  return Boolean(process.env.NETLIFY || process.env.KEBAB_HOST === 'netlify');
}

/** Persistenza senza D1: Netlify Blobs (demo pubblica). */
export function useBlobPersistence() {
  if (process.env.KEBAB_PERSISTENCE === 'blobs') return true;
  if (process.env.KEBAB_PERSISTENCE === 'sql') return false;
  return isNetlifyHost() && !process.env.TURSO_DATABASE_URL;
}

/** Demo pubblica senza header Sites/ChatGPT. */
export function isPublicDemoAuth() {
  if (process.env.KEBAB_DEMO_MODE === 'private') return false;
  if (process.env.KEBAB_DEMO_MODE === 'public') return true;
  return isNetlifyHost();
}

export function publicDemoUser() {
  const userId = process.env.KEBAB_DEMO_OWNER_ID?.trim() || 'netlify-demo-owner';
  return {
    userId,
    displayName: 'Demo pubblica',
    email: 'demo@kebab-studio.local',
    fullName: 'Demo pubblica',
  };
}
