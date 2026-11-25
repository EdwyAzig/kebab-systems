'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';

type Props = { titleId: string; className?: string; onClose: () => void; children: ReactNode | ((close: () => void) => ReactNode) };

export default function AnimatedDialog({ titleId, className = '', onClose, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const callback = useRef(onClose);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [closing, setClosing] = useState(false);
  callback.current = onClose;

  useEffect(() => {
    const dialog = ref.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialog?.showModal();
    return () => {
      document.body.style.overflow = previousOverflow;
      if (timer.current) clearTimeout(timer.current);
      if (dialog?.open) dialog.close();
    };
  }, []);

  const close = useCallback(() => {
    if (timer.current) return;
    setClosing(true);
    const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 190;
    timer.current = setTimeout(() => { ref.current?.close(); callback.current(); }, duration);
  }, []);

  return <dialog ref={ref} className={`ui-dialog ${className}`} data-state={closing ? 'closing' : 'open'} aria-labelledby={titleId}
    onCancel={(event) => { event.preventDefault(); close(); }}
    onClick={(event) => { if (event.target === event.currentTarget) close(); }}>
    {typeof children === 'function' ? children(close) : children}
  </dialog>;
}
