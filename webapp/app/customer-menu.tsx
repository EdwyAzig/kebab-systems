'use client';
import {useDemo} from './workspace-client';

import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { BookOpen, Search, X, Wheat, RefreshCw, ChevronDown, Check } from 'lucide-react';
import type { Category, Product } from '../lib/catalog';
import { customerMenuSections, filterCustomerMenu } from '../lib/customer-menu';
import MenuProductGrid from './menu-sections';
import FoodIcon from './ui/food-icon';
import Modal from './ui/modal';

export default function CustomerMenu({ items, categories, loading, onSelect, onInfo, onCredits, cart }: {
  items: Product[]; categories: Category[]; loading: boolean; onSelect: (id: string) => void;
  onInfo: () => void; onCredits: () => void; cart: ReactNode;
}) {
  const demo=useDemo();
  const [activeId, setActiveId] = useState('');
  const [query, setQuery] = useState('');
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [jumpTarget, setJumpTarget] = useState<string | null>(null);
  const [controlsHidden, setControlsHidden] = useState(false);
  const controlsRef = useRef<HTMLDivElement>(null);
  const controlsHeight = useRef(0);
  const holdControlsUntil = useRef(0);
  const controlsHiddenRef = useRef(false);
  function changeControlsVisibility(hidden: boolean) {
    if (controlsHiddenRef.current === hidden) return;
    controlsHiddenRef.current = hidden;
    setControlsHidden(hidden);
  }
  const resultsRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLElement>(null);
  const sections = customerMenuSections(items, categories);
  const sectionKey = sections.map((section) => `${section.id}:${section.items.length}`).join('|');
  const searching = query.trim().length > 0;
  const matches = filterCustomerMenu(items, query);
  const currentSection = sections.find((section) => section.id === activeId) ?? sections[0];

  useEffect(() => { resultsRef.current?.scrollTo({ top: 0, behavior: 'instant' }); }, [query]);

  useEffect(() => {
    const root = resultsRef.current;
    const controls = controlsRef.current;
    if (!root || !controls) return;
    const mobile = window.matchMedia('(max-width:700px)');
    const menu = root.closest('.customer-menu');
    let previous = root.scrollTop, distance = 0;
    function reveal() { distance = 0; changeControlsVisibility(false); }
    function measureControls() {
      if (!root || !controls) return;
      const height = mobile.matches ? controls.offsetHeight : 0;
      if (height === controlsHeight.current) return;
      controlsHeight.current = height;
      root.style.setProperty('--browse-height', `${height}px`);
    }
    function onViewportChange() { measureControls(); reveal(); }
    function onScroll() {
      if (!root) return;
      const end = Math.max(0, root.scrollHeight - root.clientHeight);
      const current = Math.max(0, Math.min(root.scrollTop, end));
      const delta = current - previous;
      previous = current;
      const typing = document.activeElement?.matches('input,textarea') && controls?.contains(document.activeElement);
      if (!mobile.matches || menu?.classList.contains('is-searching') || current <= Math.max(24, controlsHeight.current) || Date.now() < holdControlsUntil.current || typing) { reveal(); return; }
      if (Math.abs(delta) < 2) return;
      distance = Math.sign(distance) === Math.sign(delta) ? distance + delta : delta;
      if (distance > 32) changeControlsVisibility(true);
      else if (distance < -16) reveal();
    }
    root.addEventListener('scroll', onScroll, { passive: true });
    mobile.addEventListener('change', onViewportChange);
    const observer = new ResizeObserver(measureControls);
    observer.observe(controls);
    measureControls();
    return () => {
      root.removeEventListener('scroll', onScroll);
      mobile.removeEventListener('change', onViewportChange);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    const root = resultsRef.current;
    if (!root || searching || loading) return;
    let frame = 0;
    function updateActive() {
      if (!root) return;
      const sectionElements = [...root.querySelectorAll<HTMLElement>('[data-menu-section]')];
      const coveredTop = controlsHiddenRef.current ? 0 : controlsHeight.current;
      const threshold = root.getBoundingClientRect().top + coveredTop + 65;
      let current: HTMLElement | undefined = sectionElements[0];
      for (const section of sectionElements) {
        if (section.getBoundingClientRect().top <= threshold) current = section;
        else break;
      }
      if (root.scrollHeight - root.clientHeight - root.scrollTop < 2) current = sectionElements.at(-1);
      if (current) setActiveId(current.dataset.menuSection ?? '');
    }
    function onScroll() { cancelAnimationFrame(frame); frame = requestAnimationFrame(updateActive); }
    root.addEventListener('scroll', onScroll, { passive: true });
    const observer = new ResizeObserver(onScroll);
    observer.observe(root);
    updateActive();
    return () => { root.removeEventListener('scroll', onScroll); observer.disconnect(); cancelAnimationFrame(frame); };
  }, [sectionKey, searching, loading]);

  useEffect(() => {
    const rail = railRef.current;
    const button = rail?.querySelector<HTMLElement>('[aria-current="location"]');
    if (!rail || !button) return;
    const top = button.getBoundingClientRect().top - rail.getBoundingClientRect().top + rail.scrollTop;
    if (top < rail.scrollTop || top + button.offsetHeight > rail.scrollTop + rail.clientHeight) {
      rail.scrollTo({ top: Math.max(0, top - (rail.clientHeight - button.offsetHeight) / 2), behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    }
  }, [activeId, searching]);

  useEffect(() => {
    if (!jumpTarget || searching || loading) return;
    const root = resultsRef.current;
    const target = document.getElementById(`menu-category-${jumpTarget}`);
    if (root && target) root.scrollTo({ top: target.getBoundingClientRect().top - root.getBoundingClientRect().top + root.scrollTop - controlsHeight.current - 12, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    setJumpTarget(null);
  }, [jumpTarget, searching, loading]);

  function jumpToCategory(id: string) { holdControlsUntil.current = Date.now() + 600; changeControlsVisibility(false); setQuery(''); setJumpTarget(id); setCategoriesOpen(false); }

  return <section className={`customer-menu${searching ? ' is-searching' : ''}`} id="menu" aria-label="Menù del locale">
    <div className={`customer-browse-controls${controlsHidden ? ' is-collapsed' : ''}`} ref={controlsRef} inert={controlsHidden} onFocusCapture={() => changeControlsVisibility(false)}><div className="customer-browse-controls-inner">
    <div className="customer-menu-toolbar">
      <div className="customer-menu-heading"><h1>Menù</h1></div>
      <label className="search-box customer-menu-search"><Search size={20} aria-hidden="true" /><input type="search" maxLength={100} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cerca un piatto o ingrediente" aria-label="Cerca in tutto il menù" />{query && <button type="button" onClick={() => setQuery('')} aria-label="Cancella ricerca"><X size={18} /></button>}</label>
    </div>
    <nav className="customer-category-chips" aria-label="Categorie rapide">{sections.map(section => <button key={section.id} aria-current={!searching && currentSection?.id === section.id ? 'location' : undefined} onClick={() => jumpToCategory(section.id)}>{section.name}</button>)}</nav>
    </div></div>
    <div className="customer-mobile-category-bar"><button onClick={() => setCategoriesOpen(true)} aria-label={`Scegli categoria: ${searching ? 'Tutte le categorie' : currentSection?.name ?? 'Menù'}`} aria-haspopup="dialog" aria-expanded={categoriesOpen}><BookOpen size={20} /><strong>{searching ? 'Tutte le categorie' : currentSection?.name ?? 'Menù'}</strong><ChevronDown size={19} /></button><span>{sections.length} categorie</span></div>
    <div className="customer-menu-workspace">
      <nav className="customer-category-rail" ref={railRef} aria-label="Categorie del menù">
        <p className="customer-rail-label">Sfoglia il menù</p>
        <button className="customer-rail-start" onClick={() => { if (sections[0]) jumpToCategory(sections[0].id); }}><BookOpen size={23} /><span>Tutto il menù</span><small>{items.length}</small></button>
        {sections.map((section) => <button type="button" key={section.id} className={!searching && currentSection?.id === section.id ? 'active' : ''} aria-current={!searching && currentSection?.id === section.id ? 'location' : undefined} aria-controls={`menu-category-${section.id}`} onClick={() => jumpToCategory(section.id)}><FoodIcon id={section.id} size={28} /><span>{section.name}</span><small>{section.items.length}</small></button>)}
      </nav>
      <div className="customer-menu-main">
        {searching ? <div className="customer-results-heading"><h2 id="customer-results-title">Risultati per “{query.trim()}”</h2><span role="status" aria-live="polite">{matches.length} {matches.length === 1 ? 'proposta' : 'proposte'}</span>{/^\s*(senza|no)\s+/i.test(query) && matches.length > 0 && <p className="customization-search-hint">Apri un prodotto e togli l’ingrediente nelle scelte. La ricerca non modifica la ricetta né verifica gli allergeni.</p>}</div> : <h2 id="customer-results-title" className="sr-only">Tutto il menù</h2>}
        <div className="customer-menu-results" id="customer-menu-results" ref={resultsRef} role="region" tabIndex={0} aria-labelledby="customer-results-title" aria-busy={loading}>
          {loading ? <div className="loading-state"><RefreshCw className="spin" /> Prepariamo il menù…</div> : matches.length ? searching ? <MenuProductGrid items={matches} onSelect={onSelect} /> : sections.map((section, sectionIndex) => <section key={section.id} id={`menu-category-${section.id}`} data-menu-section={section.id} className="customer-catalog-section" aria-labelledby={`menu-title-${section.id}`}><header><div><h3 id={`menu-title-${section.id}`}>{section.name}</h3></div><span>{section.items.length}</span></header>{section.groups.map((group, groupIndex) => <div className="customer-product-group" key={group.id}>{section.groups.length > 1 && <h4 className="customer-group-heading">{group.name}</h4>}<MenuProductGrid items={group.items} onSelect={onSelect} prioritizeFirst={sectionIndex === 0 && groupIndex === 0} /></div>)}</section>) : <div className="empty-state"><Search size={32} /><h3>{searching ? 'Nessun piatto trovato' : 'Il menù è in preparazione'}</h3><p>{searching ? 'Prova un altro nome o ingrediente.' : 'Le proposte del locale compariranno qui.'}</p>{searching && <button className="secondary" onClick={() => setQuery('')}>Cancella ricerca</button>}</div>}
          <div className="customer-menu-notes"><button onClick={onInfo}><Wheat size={16} /> Informazioni e allergeni</button><button onClick={onCredits}>Foto illustrative e crediti</button>{demo&&<span>Demo · pagamento al ritiro simulato</span>}</div>
        </div>
      </div>
      {cart}
    </div>
    {categoriesOpen && <Modal title="Scegli una categoria" icon={BookOpen} onClose={() => setCategoriesOpen(false)} className="customer-category-dialog"><nav aria-label="Vai alla categoria" className="customer-category-picker">{sections.map((section) => <button key={section.id} onClick={() => jumpToCategory(section.id)} aria-current={!searching && currentSection?.id === section.id ? 'location' : undefined}><FoodIcon id={section.id} size={28} /><span><strong>{section.name}</strong><small>{section.items.length} {section.items.length === 1 ? 'proposta' : 'proposte'}</small></span>{!searching && currentSection?.id === section.id && <Check size={18} />}</button>)}</nav></Modal>}
  </section>;
}
