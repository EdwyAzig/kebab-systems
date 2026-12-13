import { notFound, redirect } from 'next/navigation';
import { headers } from 'next/headers';
import { tenantSlugFromHost } from '../../lib/tenant-host';
import { liveUser } from '../../lib/live-auth';
import { ownedVenue, ownerVenueSettings, validVenueSlug, venueBySlug } from '../../lib/venue-registry';
import { venueRole } from '../../lib/venue-access';
import { publicSettings } from '../../lib/public-settings';
import { loadSettings } from '../../lib/store';
import { withWorkspaceScope } from '../../lib/workspace-scope';
import Studio from '../studio';
import VenueOnboarding from '../venue-onboarding';
export const dynamic = 'force-dynamic';
export default async function ManagementPage({ searchParams }: { searchParams: Promise<{ invito?: string; locale?: string }> }) {
  const query = await searchParams;
  if (query.locale && !validVenueSlug(query.locale)) notFound();
  const next = query.locale ? `/gestione?locale=${query.locale}` : query.invito && /^[a-f0-9]{64}$/.test(query.invito) ? '/gestione?invito=' + query.invito : '/gestione';
  const user = await liveUser(); if (!user) redirect('/accedi?returnTo=' + encodeURIComponent(next));
  const hostSlug=tenantSlugFromHost((await headers()).get('host'),process.env.REBITES_TENANT_DOMAIN);
  if (hostSlug && query.locale && hostSlug !== query.locale) notFound();
  const slug = hostSlug ?? query.locale;
  const venue = slug ? await venueBySlug(slug) : await ownedVenue(user.userId);
  if (slug && !venue) notFound();
  if (!venue) return user.canProvisionVenue ? <VenueOnboarding domain={process.env.REBITES_TENANT_DOMAIN} /> : <main className="workspace-welcome"><h1>Nessun locale associato</h1><p>Se lavori in cucina, apri il link ricevuto dal gestore. Per attivare un nuovo locale, chiedi l’accesso al team REBITES.</p><a className="text-button" href="https://reflaxel.com/rebites">Richiedi accesso</a></main>;
  const role = await venueRole(venue, user.userId);
  if (role === 'customer') notFound();
  const settings = role === 'owner' ? await ownerVenueSettings(venue, user) : await withWorkspaceScope({ mode: 'live', ownerId: venue.ownerId, user, authenticated: true, role, slug: venue.slug }, () => loadSettings(venue.ownerId));
  return <Studio mode="live" initialView={role === 'owner' ? 'manage' : 'kitchen'} canManage={role === 'owner'} kitchenOnly={role === 'kitchen'} initialSettings={role === 'owner' ? settings : publicSettings(settings)} venueSlug={venue.slug} />;
}
