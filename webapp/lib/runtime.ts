/** Hosting runtime helpers — Netlify public demo vs Cloudflare Sites. */

/** Segnali tipici del runtime Netlify (build e Functions). */
export function isNetlifyHost() {
  return Boolean(
    process.env.NETLIFY ||
      process.env.NETLIFY_DEV ||
      process.env.KEBAB_HOST === 'netlify' ||
      process.env.SITE_ID ||
      process.env.DEPLOY_ID ||
      process.env.DEPLOY_URL?.includes('netlify.app') ||
      process.env.URL?.includes('netlify.app'),
  );
}

/** Persistenza senza D1: Netlify Blobs (demo pubblica). */
export function useBlobPersistence() {
  if (process.env.KEBAB_PERSISTENCE === 'blobs') return true;
  if (process.env.KEBAB_PERSISTENCE === 'sql') return false;
  return isNetlifyHost() && !process.env.TURSO_DATABASE_URL;
}

/**
 * Demo pubblica senza header Sites/ChatGPT.
 * Su Netlify le env del toml a volte non bastano: usiamo anche SITE_ID/DEPLOY_*.
 */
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
