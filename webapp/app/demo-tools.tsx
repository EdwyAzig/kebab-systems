'use client';
import { useEffect, useRef, useState } from 'react';
import { Check, ChefHat, ChevronDown, Copy, Download, Gift, Play, QrCode, RotateCcw, Share2, Store, Utensils } from 'lucide-react';
import Modal from './ui/modal';
import { clearCartStorage } from '../lib/cart-storage';
import { demoLink } from '../lib/demo-session';
import './demo-tools.css';
import {useDemoPublicUrl} from './demo-public-url';

export type DemoDestination = 'menu' | 'kitchen' | 'company' | 'collaboration';
export function DemoGuide({ onNavigate, workspaceId = '' }: { onNavigate: (target: DemoDestination) => void; workspaceId?: string }) {
  const [done, setDone] = useState<number[]>([]);
  const steps = [
    { title: 'Fagli fare un ordine', detail: 'Scegli un kebab, cambia un ingrediente e vai al riepilogo. Il totale si aggiorna.', action: 'Apri menù', target: 'menu' as const, icon: Utensils },
    { title: 'Portalo in cucina', detail: 'Apri la coda, accetta una comanda e segnala quando è pronta. Provala anche sul telefono.', action: 'Apri cucina', target: 'kitchen' as const, icon: ChefHat },
    { title: 'Fallo sentire a casa', detail: 'Prova il nome del locale, il logo e gli orari. Il menù si modifica da Il mio menù.', action: 'Personalizza', target: 'company' as const, icon: Store },
    { title: 'Lasciagli la demo', detail: 'Mostra il QR e lascia provare il gestore. Se è interessato, crea un invito per la sua sede.', action: 'Invita locale', target: 'collaboration' as const, icon: Gift },
  ];
  useEffect(() => { try { setDone(JSON.parse(sessionStorage.getItem(`demo-guide:${workspaceId}`) ?? '[]')); } catch { setDone([]); } }, [workspaceId]);
  function toggle(index: number) { const next = done.includes(index) ? done.filter(i => i !== index) : [...done, index]; setDone(next); try { sessionStorage.setItem(`demo-guide:${workspaceId}`, JSON.stringify(next)); } catch { /* Optional device preference. */ } }
  return <div className="demo-guide"><p className="demo-short-copy">Un giro di 3 minuti. Nessun acquisto e nessun pagamento reale.</p><div className="demo-guide-progress"><progress max={4} value={done.length} aria-label="Passaggi della presentazione completati" /><span>{done.length}/4</span></div>{steps.map((step, index) => <article key={step.target} className={done.includes(index) ? 'is-complete' : ''}><button className="demo-step-check" aria-label={`${done.includes(index) ? 'Da mostrare' : 'Segna mostrato'}: ${step.title}`} aria-pressed={done.includes(index)} onClick={() => toggle(index)}>{done.includes(index) ? <Check size={19} /> : <step.icon size={22} />}</button><div><h3>{step.title}</h3><p>{step.detail}</p><button className="text-button" onClick={() => onNavigate(step.target)}><Play size={16} />{step.action}</button></div></article>)}<details><summary>Come cominciare la conversazione</summary><p>«Ti faccio vedere come un cliente può ordinare dal telefono e come arriva l’ordine in cucina. Facciamo una prova insieme?»</p><p>Chiedi come riceve gli ordini oggi, dove perde tempo e cosa vorrebbe semplificare. Non promettere pagamenti già attivi o funzioni non collaudate.</p></details></div>;
}

export function DemoShare({ inviteToken, restaurantName }: { inviteToken?: string; restaurantName?: string }) {
  const [link, setLink] = useState(''); const [message, setMessage] = useState('');
  const publicUrl=useDemoPublicUrl();
  useEffect(() => { setLink(demoLink(location.origin, inviteToken,publicUrl)); }, [inviteToken,publicUrl]);
  async function copy() { try { await navigator.clipboard.writeText(link); setMessage('Link copiato.'); } catch { setMessage('Seleziona il link qui sotto e copialo.'); } }
  async function share() { if (navigator.share) { try { await navigator.share({ title: restaurantName ? `Demo per ${restaurantName}` : 'Prova il gestionale', url: link }); } catch (error) { if (!(error instanceof Error) || error.name !== 'AbortError') await copy(); } } else await copy(); }
  const qr = `/api/demo/qr${inviteToken ? `?invito=${encodeURIComponent(inviteToken)}` : ''}`;
  const local = link && ['localhost', '127.0.0.1', '[::1]'].includes(new URL(link).hostname);
  return <div className="demo-share"><div className="demo-qr-frame">{link && <img width={280} height={280} src={qr} alt={restaurantName ? `QR della demo per ${restaurantName}` : 'QR della demo indipendente'} />}</div><h3>{inviteToken ? `QR invito · ${restaurantName ?? 'Presenta un locale'}` : 'QR demo indipendente'}</h3><p>Apre una demo indipendente sul suo telefono: gli ordini di prova non arrivano nella tua cucina.</p><p>{inviteToken ? 'Questo QR conserva il tuo invito. L’attribuzione e il premio seguono le condizioni mostrate in Collabora.' : 'Per attribuire una presentazione usa il QR invito in Collabora.'}</p><div className="demo-share-actions"><button className="primary" disabled={!link} onClick={() => void share()}><Share2 size={19} />Condividi</button><button className="secondary" disabled={!link} onClick={() => void copy()}><Copy size={18} />Copia link</button></div><input readOnly aria-label="Link della demo" value={link} onFocus={event => event.currentTarget.select()} /><a href={qr} download="demo-kebab.svg" className="text-button"><Download size={17} />Scarica QR</a>{local && <p className="demo-local-note">Sei su localhost: questo QR funziona su questo dispositivo. Per mostrarlo su un altro telefono apri la demo da un indirizzo pubblico o di rete raggiungibile.</p>}{message && <p role="status">{message}</p>}</div>;
}

export default function DemoTools({ onNavigate, onReset, workspaceId }: { onNavigate: (target: DemoDestination) => void; onReset: () => void; workspaceId: string }) {
  const [panel, setPanel] = useState<'guide' | 'share' | 'reset' | null>(null); const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const toolsRef = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const close = (event: PointerEvent) => { if (toolsRef.current && event.target instanceof Node && !toolsRef.current.contains(event.target)) toolsRef.current.open = false; };
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape' && toolsRef.current?.open) { toolsRef.current.open = false; toolsRef.current.querySelector('summary')?.focus(); } };
    document.addEventListener('pointerdown', close); document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', escape); };
  }, []);
  function openPanel(next: 'guide' | 'share' | 'reset') { if (toolsRef.current) toolsRef.current.open = false; setPanel(next); }
  async function reset() {
    setBusy(true); setError('');
    try { const response = await fetch('/api/demo/session', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(workspaceId ? { 'X-Demo-Workspace': workspaceId } : {}) }, body: JSON.stringify({ action: 'reset' }) }); const result = await response.json() as { error?: string }; if (!response.ok) throw new Error(result.error ?? 'Riprova il ripristino.'); clearCartStorage(); onReset(); setPanel(null); }
    catch (error) { setError(error instanceof Error ? error.message : 'Ripristino non riuscito.'); } finally { setBusy(false); }
  }
  return <><details className="demo-tools" ref={toolsRef}><summary aria-label="REBITES Demo: guida, QR e ripristino"><span className="demo-tools-brand">REBITES</span><b>DEMO</b><ChevronDown size={14} /></summary><div className="demo-tools-menu" role="group" aria-label="Strumenti della demo"><strong>REBITES · DEMO</strong><button onClick={() => openPanel('guide')}><Play size={20} /><span>Guida rapida</span></button><button onClick={() => openPanel('share')}><QrCode size={20} /><span>Mostra QR</span></button><button onClick={() => openPanel('reset')}><RotateCcw size={20} /><span>Ricomincia</span></button><small>Spazio personale · solo dati di prova</small></div></details>{panel && <Modal title={panel === 'guide' ? 'Mostralo in 3 minuti' : panel === 'share' ? 'Fai provare la demo' : 'Pronto per un’altra presentazione?'} onClose={() => { if (!busy) { setPanel(null); setError(''); } }} icon={panel === 'share' ? QrCode : panel === 'reset' ? RotateCcw : Play}>{panel === 'guide' ? <DemoGuide workspaceId={workspaceId} onNavigate={target => { setPanel(null); onNavigate(target); }} /> : panel === 'share' ? <DemoShare /> : <div className="demo-reset"><p>Riparti dal menù e dagli ordini di esempio. Le modifiche di questa prova e il carrello spariscono dalla demo.</p><p><strong>Il tuo nome e il profilo collaboratore restano.</strong> Le segnalazioni salvate con email sono separate dalla prova.</p><small>La demo si rinnova anche automaticamente dopo 24 ore.</small>{error && <p role="alert" className="error-text">{error}</p>}<div className="demo-share-actions"><button className="secondary" disabled={busy} onClick={() => setPanel(null)}>Continua la prova</button><button className="primary" disabled={busy} onClick={() => void reset()}><RotateCcw size={18} />{busy ? 'Ripristino…' : 'Ricomincia'}</button></div></div>}</Modal>}</>;
}
