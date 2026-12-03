import fs from 'node:fs/promises';
import postgres from 'postgres';
import { loadProjectEnv } from './tool-environment.mjs';
loadProjectEnv(process.cwd());
if (!process.env.DATABASE_URL) { console.error('Configura DATABASE_URL nell’hosting o nell’ambiente del terminale. Nessuna credenziale viene richiesta ai singoli locali.'); process.exit(1); }
const sql = postgres(process.env.DATABASE_URL, { ssl: 'require', max: 1, connect_timeout: 15 });
try {
  if (process.argv.includes('--apply')) {
    const migrations = await Promise.all(['supabase_0001_init.sql','supabase_0002_atomic_orders.sql'].map(file => fs.readFile(new URL(`../drizzle/${file}`,import.meta.url),'utf8')));
    await sql.begin(async transaction => { await transaction`set local lock_timeout = '5s'`; await transaction`set local statement_timeout = '30s'`; for (const migration of migrations) await transaction.unsafe(migration); });
  }
  const [result] = await sql`select to_regprocedure('public.commit_restaurant_order(text,text,text,jsonb,boolean)') is not null as installed`;
  console.log(result.installed ? 'Database piattaforma predisposto.' : 'Migrazione ordini da applicare con --apply.');
  if (!result.installed) process.exitCode = 1;
} catch (error) { console.error('Installazione non completata ('+(error.code || 'connessione')+'). Nessuna chiave viene mostrata.'); process.exitCode = 1; }
finally { await sql.end({ timeout: 2 }); }
