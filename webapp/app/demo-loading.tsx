'use client';
import {ChefHat,Check,ClipboardList,Flame,Smartphone,UtensilsCrossed} from 'lucide-react';
import './demo-loading.css';

/** Decorative illustration of an order moving from the phone to the kitchen. */
export function RebitesDemoLoader({embedded=false,leaving=false,slow=false,destination}:{embedded?:boolean;leaving?:boolean;slow?:boolean;destination?:string}){
  return <section className={'rb-demo-intro'+(embedded?' rb-demo-intro--embedded':'')+(leaving?' is-leaving':'')} aria-label={'Caricamento della demo REBITES'}>
    <div className="rb-intro-grain" aria-hidden="true"/>
    <div className="rb-intro-content">
      <div className="rb-intro-brand"><UtensilsCrossed size={24} aria-hidden="true"/><strong>{'RE'}<span>{'BITES'}</span></strong><span className="rb-intro-demo">{'DEMO INTERATTIVA'}</span></div>
      <div className="rb-intro-scene" aria-hidden="true">
        <div className="rb-intro-halo"/><div className="rb-intro-orbit"/>
        <svg className="rb-intro-connections" viewBox="0 0 760 330" fill="none"><path className="rb-intro-track" d="M180 190C245 295 305 294 379 235S516 94 593 160"/><path className="rb-intro-signal" d="M180 190C245 295 305 294 379 235S516 94 593 160"/><circle className="rb-intro-packet" r="5" fill="#ffb36b"/></svg>
        <div className="rb-intro-phone">
          <div className="rb-intro-phone-speaker"/>
          <div className="rb-intro-phone-heading"><UtensilsCrossed size={16}/><span>{'REBITES'}</span></div>
          <div className="rb-intro-menu-photo"><Burger/></div>
          <div className="rb-intro-menu-lines"><i/><i/></div>
          <div className="rb-intro-menu-options"><span/><span/><span/></div>
          <div className="rb-intro-order-button"><span>{'Il tuo ordine'}</span><Check size={15}/></div>
          <span className="rb-intro-phone-touch"/>
        </div>
        <div className="rb-intro-bag-wrap">
          <div className="rb-intro-steam"><i/><i/><i/></div>
          <svg className="rb-intro-bag" viewBox="0 0 240 285" fill="none">
            <ellipse cx="121" cy="266" rx="80" ry="10" fill="#100b14" opacity=".28"/>
            <g className="rb-intro-fries" stroke="#e88a31" strokeWidth="1.5">
              <rect x="70" y="27" width="13" height="104" rx="5" fill="#ffd183" transform="rotate(-15 70 27)"/>
              <rect x="96" y="12" width="13" height="116" rx="5" fill="#ffdf9a" transform="rotate(-5 96 12)"/>
              <rect x="120" y="20" width="13" height="108" rx="5" fill="#ffd183" transform="rotate(7 120 20)"/>
              <rect x="146" y="32" width="13" height="100" rx="5" fill="#ffdf9a" transform="rotate(16 146 32)"/>
            </g>
            <path d="M48 94 65 72h111l18 22-16 154H63L48 94Z" fill="#b74d24"/>
            <path d="M48 94h146l-12 156a8 8 0 0 1-8 7H69a8 8 0 0 1-8-7L48 94Z" fill="#fa9b55"/>
            <path d="m48 94 18 14 9 137-14 5L48 94Z" fill="#df7738"/><path d="m194 94-16 14-9 137 13 5 12-156Z" fill="#ffc282"/>
            <path d="M88 115c0-22 8-35 33-35s33 13 33 35" stroke="#71321f" strokeWidth="6" strokeLinecap="round"/>
            <path d="M90 115c0-20 8-31 31-31s31 11 31 31" stroke="#ffcf9f" strokeWidth="3" strokeLinecap="round"/>
            <rect x="82" y="144" width="81" height="68" rx="11" fill="#fff4df" transform="rotate(-6 82 144)"/>
            <path d="m109 155-7 13m0-16 14 19m-13-19 9 3m-12 2 9 3m23-9-18 25m13-24c8 2 7 11 1 11" stroke="#a14621" strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M98 188h47m-38 6h27" stroke="#a14621" strokeWidth="4" strokeLinecap="round"/>
            <path d="m80 231 17 2m52-6 14-2" stroke="#fff0d3" strokeWidth="2" strokeLinecap="round" opacity=".6"/>
          </svg>
          <span className="rb-intro-bag-seal"><Check size={19}/></span>
        </div>
        <div className="rb-intro-kitchen">
          <div className="rb-intro-kitchen-top"><span><ChefHat size={20}/></span><div><strong>{'In cucina'}</strong><i/></div><Flame size={18}/></div>
          <div className="rb-intro-ticket"><div><ClipboardList size={17}/><span>{'Nuova comanda'}</span></div><i/><i/><div className="rb-intro-ticket-items"><span/><span/><span/></div><div className="rb-intro-ticket-check"><Check size={14}/><i/></div></div>
        </div>
        <span className="rb-intro-spark rb-intro-spark--one"/><span className="rb-intro-spark rb-intro-spark--two"/><span className="rb-intro-spark rb-intro-spark--three"/>
        <span className="rb-intro-star rb-intro-star--one">✦</span><span className="rb-intro-star rb-intro-star--two">✦</span>
        <span className="rb-intro-leaf rb-intro-leaf--one"/><span className="rb-intro-leaf rb-intro-leaf--two"/>
      </div>
      <div className="rb-intro-copy" role="status" aria-live="polite" aria-atomic="true"><h1>{'Si accende il tuo locale.'}<span>{'Un assaggio di REBITES.'}</span></h1><p>{'Menù, ordini e cucina. Tra poco puoi provare tutto.'}</p></div>
      <div className="rb-intro-flow" aria-hidden="true"><span><Smartphone size={17}/>{'Menù'}</span><i/><span><ClipboardList size={17}/>{'Ordini'}</span><i/><span><ChefHat size={18}/>{'Cucina'}</span></div>
      <div className="rb-intro-loading-line" aria-hidden="true"><span/></div>
      <p className="rb-intro-footnote">{'Solo dati di esempio. Nessun pagamento reale.'}</p>
      {destination&&(slow||!embedded)&&<div className="rb-intro-slow">{slow&&<p>{'Il caricamento sta richiedendo un po’ più di tempo.'}</p>}<a href={destination}>{'Riprova l’apertura'}</a></div>}
    </div>
  </section>;
}
function Burger(){
  return <svg viewBox="0 0 140 90" fill="none"><ellipse cx="70" cy="79" rx="48" ry="5" fill="#bd6339" opacity=".13"/><g className="rb-intro-burger-top"><path d="M27 37C28 4 111 4 113 37H27Z" fill="#ed994c"/><path d="M34 30C41 10 99 10 106 30" stroke="#ffc67e" strokeWidth="3" strokeLinecap="round"/><path d="m48 21 3 2m16-6 3 2m18 2 3-2" stroke="#fff0cc" strokeWidth="3" strokeLinecap="round"/></g><path className="rb-intro-burger-greens" d="m25 42 13-5 14 7 17-6 13 7 18-7 14 5-6 9H31l-6-10Z" fill="#73a568"/><path d="M30 50h80v10H30z" fill="#813e2d"/><path className="rb-intro-burger-cheese" d="m29 48 32-2 19 10 15-9 16 1" fill="#ffcd65"/><path d="M28 64h84c-3 15-80 15-84 0Z" fill="#e9974f"/></svg>;
}
