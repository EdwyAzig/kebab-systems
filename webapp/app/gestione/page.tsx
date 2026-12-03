import { redirect } from 'next/navigation';
import { liveUser } from '../../lib/live-auth';
import { ownedVenue } from '../../lib/venue-registry';
import { loadSettings } from '../../lib/store';
import { withWorkspaceScope } from '../../lib/workspace-scope';
import Studio from '../studio';
import VenueOnboarding from '../venue-onboarding';
export const dynamic = 'force-dynamic';
export default async function ManagementPage({ searchParams }: { searchParams: Promise<{ invito?: string }> }) {
  const query = await searchParams; const next = query.invito && /^[a-f0-9]{64}$/.test(query.invito) ? '/gestione?invito=' + query.invito : '/gestione';
  const user = await liveUser(); if (!user) redirect('/accedi?returnTo=' + encodeURIComponent(next));
  const venue = await ownedVenue(user.userId); if (!venue) return <VenueOnboarding />;
  const settings = await withWorkspaceScope({ mode: 'live', ownerId: venue.ownerId, user, authenticated: true, role: 'owner', slug: venue.slug }, () => loadSettings(venue.ownerId));
  return <Studio mode="live" initialView="manage" canManage initialSettings={settings} venueSlug={venue.slug} />;
}
