'use client';

import { ChevronDown, ExternalLink, Store, Wheat, Wallet, Clock3 } from 'lucide-react';

export default function InfoContent({ name }: { name: string }) {
  return <div className="info-content">
    <div className="info-intro"><span><Store size={25} /></span><div><h3>{name}</h3><p>Locale dimostrativo · ordini di prova</p></div></div>
    <div className="info-quick-facts"><div><Wallet size={23} /><strong>Paghi al ritiro</strong><span>Nessun addebito nella demo</span></div><div><Clock3 size={23} /><strong>Ritiro nel locale</strong><span>Orario indicativo</span></div></div>
    <details className="info-disclosure"><summary><Wheat size={22} /><span><strong>Ingredienti e allergeni</strong><small>Modelli da verificare con il gestore</small></span><ChevronDown size={18} /></summary><div><p>Gli allergeni presenti e le possibili contaminazioni sono indicati separatamente nelle schede. Il gestore deve verificare ricetta, carne, salse e supplementi.</p><p>Togliere un ingrediente non garantisce l’assenza di contaminazioni. Fotografie e nomi dei piatti non certificano la sicurezza per un’allergia.</p><a href="https://food.ec.europa.eu/food-safety/labelling-and-nutrition/food-information-consumers-legislation/distance-selling_en" target="_blank" rel="noreferrer">Informazioni della Commissione europea <ExternalLink size={14} /></a></div></details>
    <details className="info-disclosure"><summary><Store size={22} /><span><strong>Come funziona la demo</strong><small>Menu, ordini e ritiro</small></span><ChevronDown size={18} /></summary><div><p>Nomi, prezzi e ricette servono a provare il servizio e non rappresentano il listino di un ristorante reale. Gli ordini compaiono nella cucina demo; nessun pagamento viene incassato.</p><p>I tempi di ritiro sono indicativi e non prenotano una fascia a capacità limitata.</p></div></details>
  </div>;
}
