import { isPlatformAdmin, liveUser } from '../../lib/live-auth';
import PlatformPaymentSetup from '../platform-payment-setup';
import PlatformMfa from '../platform-mfa';
import '../workspace-access.css';
export const dynamic = 'force-dynamic';
export default async function PlatformPage() {
  const user = await liveUser().catch(() => null);
  if (!user || user.userId !== process.env.PLATFORM_ADMIN_USER_ID) return <main className="access-page"><section className="access-card"><h1>Area piattaforma</h1><p>Accedi con l’account amministratore abilitato nell’hosting.</p><a className="primary" href="/accedi?returnTo=/piattaforma">Accedi</a><a href="/">Torna all’inizio</a></section></main>;
  if (!isPlatformAdmin(user)) return <PlatformMfa />;
  return <PlatformPaymentSetup />;
}
