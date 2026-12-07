import { ExternalLink, MonitorPlay, Store } from 'lucide-react';
import './workspace-access.css';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { tenantSlugFromHost } from '../lib/tenant-host';
export const dynamic = 'force-dynamic';
export default async function Home() {
  const slug=tenantSlugFromHost((await headers()).get('host'),process.env.REBITES_TENANT_DOMAIN);
  if(slug)redirect('/locale/'+slug);
  return <main className="workspace-welcome"><span className="access-symbol"><Store size={34} /></span><h1>Il tuo locale, online.</h1><p>Scegli dove andare.</p><nav className="workspace-choices" aria-label="Scegli lo spazio"><a href="/gestione"><Store size={30} /><span><strong>Il mio locale</strong><small>Accedi e configura il tuo sito.</small></span></a><a href="/demo"><MonitorPlay size={30} /><span><strong>Prova la demo</strong><small>Menù, ordini e gestione di prova.</small></span></a><a href={process.env.PLATFORM_SITE_ORIGIN || 'https://reflaxel.com/rebites'}><ExternalLink size={30} /><span><strong>Scopri REBITES</strong><small>Offerta e richiesta di attivazione.</small></span></a></nav></main>;
}
