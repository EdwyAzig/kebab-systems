'use client';
import { useEffect, useState } from 'react';
import { Gift } from 'lucide-react';
import type { BusinessSettings } from '../lib/business-settings';
import { euro } from '../lib/catalog';
import Modal from './ui/modal';

export default function ReferralPrompt({ venueName, config, onExplore }: { venueName: string; config: BusinessSettings['referrals']; onExplore: () => void }) {
  const [open, setOpen] = useState(false); const [dismissed, setDismissed] = useState(false);
  const key = `referral-intro:v1:${venueName}:${config.rewardCents}:${config.paidMonths}`;
  useEffect(() => {
    if (dismissed) return;
    try { if (localStorage.getItem(key)) return; } catch { /* La preferenza di visualizzazione è facoltativa. */ }
    const timer = setTimeout(() => setOpen(true), 12000);
    return () => clearTimeout(timer);
  }, [dismissed, key]);
  function close() { setOpen(false); setDismissed(true); try { localStorage.setItem(key, 'dismissed'); } catch { /* La chiusura resta valida per questa visita. */ } }
  if (!open || dismissed) return null;
  return <Modal title="Un invito che vale un menù" icon={Gift} className="referral-prompt" onClose={close}><span className="account-gift"><Gift size={38} /></span><span className="account-kicker">PRESENTACI UN NUOVO LOCALE</span><h3>Vuoi un menù gratis?</h3><p>Fai conoscere il gestionale al tuo kebab di fiducia. Quando aderisce e completa <strong>{config.paidMonths} mensilità pagate e verificate</strong>, ricevi un buono fino a <strong>{euro(config.rewardCents)}</strong>.</p><button className="primary" onClick={() => { close(); onExplore(); }}>Scopri come ottenere il buono</button><small>Un premio per locale · condizioni nell’area Inviti.</small><small>Demo: premi di prova, nessun pagamento reale.</small><button className="text-button" onClick={close}>Magari più tardi</button></Modal>;
}
