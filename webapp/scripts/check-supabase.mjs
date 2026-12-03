import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const envPath = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '.env');
const env = Object.fromEntries(
  fs.readFileSync(envPath, 'utf8').split(/\r?\n/)
    .filter(line => line && !line.trim().startsWith('#') && line.includes('='))
    .map(line => {
      const i = line.indexOf('=');
      return [line.slice(0, i).trim(), line.slice(i + 1).trim()];
    }),
);

const commented = fs.readFileSync(envPath, 'utf8').split(/\r?\n/)
  .map(line => line.trim())
  .find(line => line.startsWith('# DATABASE_URL='));
const databaseUrl = env.DATABASE_URL
  || (commented ? commented.replace(/^#\s*DATABASE_URL=/, '') : '');

if (!databaseUrl) {
  console.error('DATABASE_URL assente');
  process.exit(1);
}

const { default: postgres } = await import('postgres').catch(() => ({ default: null }));
if (!postgres) {
  console.error('Pacchetto postgres non installato');
  process.exit(1);
}

const sql = postgres(databaseUrl, { ssl: 'require', max: 1, connect_timeout: 20 });
try {
  const tables = await sql`
    select table_name from information_schema.tables
    where table_schema = 'public'
      and table_name in ('restaurant_settings','demo_orders','platform_records')
    order by table_name`;
  console.log('tables=' + tables.map(t => t.table_name).join(','));
} catch (error) {
  console.error('fail=' + error.message);
  process.exitCode = 1;
} finally {
  await sql.end({ timeout: 2 });
}
