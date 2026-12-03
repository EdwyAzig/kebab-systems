import fs from "node:fs";
import path from "node:path";

function loadDotEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  for (const raw of fs.readFileSync(filePath, "utf8").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const index = line.indexOf("=");
    if (index <= 0) continue;
    const key = line.slice(0, index).trim();
    let value = line.slice(index + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    process.env[key] ??= value;
  }
}

/** Carica `.env` / `.env.local` del progetto senza dipendenze esterne. */
export function loadProjectEnv(projectRoot) {
  loadDotEnvFile(path.join(projectRoot, ".env"));
  loadDotEnvFile(path.join(projectRoot, ".env.local"));
}

// Shared defaults for Vite and standalone Wrangler commands. Managed Linux
// supplies its own checkout-local paths before these defaults are applied.
export function configureToolEnvironment(projectRoot) {
  loadProjectEnv(projectRoot);
  const runtimeRoot =
    process.env.SITES_RUNTIME_ROOT || path.join(projectRoot, ".sites-runtime");
  const defaults = {
    CLOUDFLARE_CF_FETCH_ENABLED: "false",
    WRANGLER_SEND_METRICS: "false",
    WRANGLER_WRITE_LOGS: "false",
    WRANGLER_LOG_PATH: path.join(runtimeRoot, "wrangler/logs"),
    WRANGLER_REGISTRY_PATH: path.join(runtimeRoot, "wrangler/dev-registry"),
    MINIFLARE_REGISTRY_PATH: path.join(runtimeRoot, "wrangler/registry"),
  };
  for (const [name, value] of Object.entries(defaults)) {
    process.env[name] ??= value;
  }
}

/** Variabili da esporre al Worker locale (Supabase, Stripe, persistenza). */
export function workerEnvVars() {
  const keys = [
    "KEBAB_PERSISTENCE",
    "SUPABASE_URL",
    "SUPABASE_ANON_KEY",
    "SUPABASE_SERVICE_ROLE_KEY",
    "STRIPE_SECRET_KEY",
    "STRIPE_WEBHOOK_SECRET",
    "STRIPE_PUBLISHABLE_KEY",
    "PLATFORM_VAULT_KEY",
    "APP_PUBLIC_URL",
    "PLATFORM_SCOPE_ID",
    "PLATFORM_ADMIN_USER_ID",
    "PLATFORM_SITE_ORIGIN",
    "PLATFORM_LEADS_ENABLED",
  ];
  /** @type {Record<string, string>} */
  const vars = {};
  for (const key of keys) {
    const value = process.env[key];
    if (value) vars[key] = value;
  }
  return vars;
}
