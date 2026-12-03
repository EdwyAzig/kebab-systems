'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { Gift, X } from 'lucide-react';
import type { BusinessSettings } from '../lib/business-settings';
import { euro } from '../lib/catalog';
import { platformBrand } from '../lib/brand';
import AnimatedDialog from './ui/animated-dialog';
import './referral-prompt.css';
import { useDemo } from './workspace-client';

const STORAGE_PREFIX = 'kebab-invite-prompt:v4';
/** Compare dopo tre minuti sul menù, così non interrompe l’arrivo. */
const MENU_DWELL_MS = 3 * 60 * 1000;

export default function ReferralPrompt({
  venueName,
  config,
  onExplore,
}: {
  venueName: string;
  config: BusinessSettings['referrals'];
  onExplore: () => void;
}) {
  const titleId = useId();
  const demo = useDemo();
  const [open, setOpen] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const opened = useRef(false);
  const key = `${STORAGE_PREFIX}:${venueName}:${config.rewardCents}:${config.paidMonths}`;

  useEffect(() => {
    if (dismissed || opened.current) return;
    try {
      if (localStorage.getItem(key)) {
        setDismissed(true);
        return;
      }
    } catch {
      /* La preferenza di visualizzazione è facoltativa. */
    }

    const timer = setTimeout(() => {
      if (opened.current || dismissed) return;
      opened.current = true;
      setOpen(true);
    }, MENU_DWELL_MS);

    return () => clearTimeout(timer);
  }, [dismissed, key]);

  function close() {
    setOpen(false);
    setDismissed(true);
    try {
      localStorage.setItem(key, 'dismissed');
    } catch {
      /* La chiusura resta valida per questa visita. */
    }
  }

  if (!open || dismissed) return null;

  const reward = euro(config.rewardCents);

  return (
    <AnimatedDialog titleId={titleId} className="referral-prompt" onClose={close}>
      {(exit) => (
        <div className="referral-prompt-card">
          <button className="referral-prompt-close" onClick={exit} aria-label="Chiudi invito">
            <X size={18} strokeWidth={1.8} />
          </button>

          <div className="referral-prompt-glow" aria-hidden="true" />
          <span className="referral-prompt-icon" aria-hidden="true">
            <Gift size={26} strokeWidth={1.55} />
          </span>

          <p className="referral-prompt-brand">{platformBrand}</p>
          <h2 id={titleId}>Tu porti il locale.<br />Noi offriamo il kebab.</h2>
          <p className="referral-prompt-lead">
            Presenta il servizio a un nuovo locale. Dopo {config.paidMonths} {config.paidMonths === 1 ? 'mensilità pagata' : 'mensilità pagate'}, ricevi un buono menù.
          </p>

          <div className="referral-prompt-prize">
            <strong>Fino a {reward}</strong>
            <span>Da usare qui da {venueName}.</span>
          </div>

          <button
            className="primary referral-prompt-cta"
            onClick={() => {
              close();
              onExplore();
            }}
          >
            Scopri come funziona
          </button>
          <button className="text-button referral-prompt-later" onClick={exit}>
            Continua a sfogliare
          </button>
          {demo && <small className="referral-prompt-demo">Demo · premi di prova</small>}
        </div>
      )}
    </AnimatedDialog>
  );
}
