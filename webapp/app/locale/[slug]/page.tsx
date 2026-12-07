import { notFound } from 'next/navigation';
import { venueBySlug } from '../../../lib/venue-registry';
import { loadSettings } from '../../../lib/store';
import { withWorkspaceScope } from '../../../lib/workspace-scope';
import Studio from '../../studio';
import { liveUser } from '../../../lib/live-auth';
import { publicSettings } from '../../../lib/public-settings';
import { headers } from 'next/headers';
import { tenantSlugFromHost } from '../../../lib/tenant-host';
export const dynamic = 'force-dynamic';
export default async function VenuePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const hostSlug=tenantSlugFromHost((await headers()).get('host'),process.env.REBITES_TENANT_DOMAIN);
  if(hostSlug && hostSlug!==slug)notFound();
  const venue = await venueBySlug(slug); if (!venue || (!venue.published && (await liveUser())?.userId !== venue.ownerId)) notFound();
  const settings = await withWorkspaceScope({ mode: 'live', ownerId: venue.ownerId, user: { userId: 'public-catalog', email: '', displayName: 'Ospite', fullName: null }, authenticated: false, role: 'customer', slug }, () => loadSettings(venue.ownerId));
  return <Studio mode="live" initialView="customer" canManage={false} initialSettings={publicSettings(settings)} venueSlug={slug} />;
}
