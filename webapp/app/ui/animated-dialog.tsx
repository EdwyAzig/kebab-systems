'use client';

import { useCallback, useEffect, useRef } from 'react';
import type { ReactNode } from 'react';

type Props = { titleId: string; className?: string; onClose: () => void; children: ReactNode | ((close: () => void) => ReactNode) };

export default function AnimatedDialog({ titleId, className = '', onClose, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const callback = useRef(onClose);
  callback.current = onClose;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const previousOverflow = document.body.style.overflow;
    const handleClose = () => { if (!dialog.open) callback.current(); };
    document.body.style.overflow = 'hidden';
    dialog.addEventListener('close', handleClose);
    dialog.showModal();
    return () => {
      dialog.removeEventListener('close', handleClose);
      document.body.style.overflow = previousOverflow;
      if (dialog.open) dialog.close();
    };
  }, []);

  const close = useCallback(() => {
    const dialog = ref.current;
    if (!dialog?.open || dialog.dataset.state === 'closing') return;
    dialog.dataset.state = 'closing';

    function finish() {
      if (dialog?.open && ref.current === dialog) dialog.close();
    }

    const transitions = dialog.getAnimations();
    if (transitions.length === 0) {
      finish();
      return;
    }
    void Promise.allSettled(transitions.map((transition) => transition.finished)).then(finish);
  }, []);

  return <dialog ref={ref} className={`ui-dialog ${className}`} aria-labelledby={titleId}
    onCancel={(event) => { event.preventDefault(); close(); }}
    onClick={(event) => { if (event.target === event.currentTarget) close(); }}>
    {typeof children === 'function' ? children(close) : children}
  </dialog>;
}
