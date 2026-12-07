'use client';
import { useEffect, useState } from 'react';
import { Store } from 'lucide-react';
export default function DemoInvitation() {
  const [expired, setExpired] = useState(false);
  const [name, setName] = useState(''); const [invalid, setInvalid] = useState(false);
  useEffect(() => { if (!name && !invalid) return; const timer = setTimeout(() => setExpired(true), 5500); return () => clearTimeout(timer); }, [name, invalid]);
  useEffect(() => {
    const token = new URL(location.href).searchParams.get('invito'); if (!token || !/^[a-f\d]{64}$/.test(token)) return;
    let active = true;
    void fetch(`/api/platform?invito=${encodeURIComponent(token)}`, { cache: 'no-store' }).then(async response => {
      const result = await response.json() as { invitation?: { restaurantName: string } }; if (!active) return;
      if (response.ok && result.invitation) setName(result.invitation.restaurantName); else setInvalid(true);
    }).catch(() => { if (active) setInvalid(true); });
    return () => { active = false; };
  }, []);
  if (!name && !invalid) return null;
  return <aside className={'demo-invitation' + (expired ? ' mobile-expired' : '')}><Store size={23} /><div><strong>{name ? `Una prova per ${name}` : 'Invito non disponibile'}</strong><p>{name ? 'Prova menù, cucina e gestione. È tutto dimostrativo.' : 'Puoi comunque esplorare la demo senza invito.'}</p></div>{name && <a className="primary" href="/accedi?returnTo=%2Fgestione">Voglio il mio sito</a>}</aside>;
}
