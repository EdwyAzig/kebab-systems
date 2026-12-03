/** Hosting runtime helpers — Netlify public demo vs Cloudflare Sites. */
import { workspaceScope } from './workspace-scope';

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

/** Persistenza centrale Postgres via Supabase (piattaforma multi-locale). */
export function useSupabasePersistence() {
  if (workspaceScope()?.mode === 'demo') return false;
  if (workspaceScope()?.mode === 'live') return true;
  if (process.env.KEBAB_PERSISTENCE === 'supabase') return true;
  if (process.env.KEBAB_PERSISTENCE === 'blobs' || process.env.KEBAB_PERSISTENCE === 'sql' || process.env.KEBAB_PERSISTENCE === 'd1') {
    return false;
  }
  return Boolean(
    process.env.SUPABASE_URL?.trim()
    && (process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || process.env.SUPABASE_ANON_KEY?.trim()),
  );
}

/** Persistenza senza D1: Netlify Blobs (demo pubblica). */
export function useBlobPersistence() {
  if (useSupabasePersistence()) return false;
  if (process.env.KEBAB_PERSISTENCE === 'blobs') return true;
  if (process.env.KEBAB_PERSISTENCE === 'sql') return false;
  return isNetlifyHost() && !process.env.TURSO_DATABASE_URL;
}

/**
 * Demo pubblica senza header Sites/ChatGPT.
 * Su Netlify le env del toml a volte non bastano: usiamo anche SITE_ID/DEPLOY_*.
 */
export function isPublicDemoAuth() {
  if (workspaceScope()) return workspaceScope()!.mode === 'demo';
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
