import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { requireLiveEnvironment } from '../lib/runtime';

let cached: SupabaseClient | null = null;

export function supabaseConfigured() {
  return Boolean(process.env.SUPABASE_URL?.trim() && process.env.SUPABASE_SERVICE_ROLE_KEY?.trim());
}

/** Client server della piattaforma. Preferire la service role: l'anon non bypassa RLS. */
export function getSupabase() {
  requireLiveEnvironment();
  if (cached) return cached;
  const url = process.env.SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) {
    throw new Error('Supabase non configurato. Imposta SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY nel .env.');
  }
  cached = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return cached;
}
