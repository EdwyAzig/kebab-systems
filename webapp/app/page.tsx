import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { liveUser } from '../lib/live-auth';
import { tenantSlugFromHost } from '../lib/tenant-host';
import AccessForm from './access-form';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Accedi · REBITES', description: 'Accedi alla gestione del tuo locale.' };

export default async function Home() {
  const slug = tenantSlugFromHost((await headers()).get('host'), process.env.REBITES_TENANT_DOMAIN);
  if (slug) redirect(`/locale/${slug}`);

  const user = await liveUser().catch(() => null);
  if (user) redirect('/gestione');

  return <AccessForm entry />;
}
