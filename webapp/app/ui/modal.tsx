'use client';

import { useId } from 'react';
import type { ReactNode } from 'react';
import { X, Layers3 } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import AnimatedDialog from './animated-dialog';

export default function Modal({ title, onClose, children, wide = false, icon: Icon = Layers3, className = '' }: {
  title: string; onClose: () => void; children: ReactNode; wide?: boolean; icon?: LucideIcon; className?: string;
}) {
  const id = useId();
  return <AnimatedDialog titleId={id} onClose={onClose} className={`modal ${wide ? 'wide' : ''} ${className}`}>
    {(close) => <div className="modal-surface">
      <header className="modal-heading"><span className="modal-heading-icon"><Icon size={22} strokeWidth={1.7} /></span><h2 id={id}>{title}</h2><button className="icon-button" onClick={close} aria-label="Chiudi finestra"><X size={20} /></button></header>
      <div className="modal-content">{children}</div>
    </div>}
  </AnimatedDialog>;
}
