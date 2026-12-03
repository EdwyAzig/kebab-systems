import { requirePlatformAdmin } from '../../lib/payments/provider-config';
import PlatformPaymentSetup from '../platform-payment-setup';
import '../workspace-access.css';
export const dynamic = 'force-dynamic';
export default async function PlatformPage() {
  try { await requirePlatformAdmin(); } catch { return <main className="access-page"><section className="access-card"><h1>Area piattaforma</h1><p>Accedi con l’account amministratore abilitato nell’hosting.</p><a className="primary" href="/accedi?returnTo=/piattaforma">Accedi</a><a href="/">Torna all’inizio</a></section></main>; }
  return <PlatformPaymentSetup />;
}
