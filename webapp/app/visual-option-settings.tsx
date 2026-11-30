'use client';

import { useState } from 'react';
import { Check, CheckCircle2, Copy, Search, X } from 'lucide-react';
import { categories, euro } from '../lib/catalog';
import type { Option, OptionGroup, Product } from '../lib/catalog';
import type { FriesPackaging } from '../lib/menu-editing';
import { drinkShelves } from '../lib/drink-shelves';
import { accompanimentPhoto, displayPhotoId, productPhotoSrc } from '../lib/kebab-preview';
import { photo } from '../lib/photos';
import FoodIcon from './ui/food-icon';

export function FriesPackagingPicker({ value, onChange }: { value: FriesPackaging; onChange: (value: FriesPackaging) => void }) {
  return <section className="fries-packaging" aria-label="Confezione patatine del locale"><header><FoodIcon id="fries" size={22} /><strong>Patatine</strong><small>Tutto il locale</small></header><div>{(['box', 'plastic', 'both'] as const).map(kind => <button key={kind} aria-pressed={value === kind} onClick={() => onChange(kind)}><span className="packaging-photos"><img src={accompanimentPhoto(kind === 'plastic' ? 'fries-medium-plastic' : 'fries-medium', 'side')} alt="" />{kind === 'both' && <img src={accompanimentPhoto('fries-medium-plastic', 'side')} alt="" />}</span><span>{kind === 'box' ? 'Scatola' : kind === 'plastic' ? 'Vaschetta' : 'Entrambe'}</span>{value === kind && <CheckCircle2 className="packaging-check" size={18} />}</button>)}</div></section>;
}

export function VisualOptions({ group, photoId, basePrice = 0, query, onOption, onDefaults }: { group: OptionGroup; photoId?: string; basePrice?: number; query: string; onOption: (id: string, patch: Partial<Option>) => void; onDefaults: (ids: string[]) => void }) {
  const [shelf, setShelf] = useState('soft');
  const shelves = group.id === 'drink' ? drinkShelves(group.options.map(option => ({ ...option, enabled: true }))) : [];
  const currentShelf = shelves.find(item => item.id === shelf) ?? shelves[0];
  const shelfIds = new Set(currentShelf?.items.flatMap(item => item.sizes.map(option => option.id)));
  const normalize = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const visible = group.options.filter(option => query ? normalize(option.name).includes(normalize(query)) : !shelves.length || shelfIds.has(option.id));
  const available = group.options.filter(option => option.enabled !== false).length;
  return <div className="owner-visual-options">
    {shelves.length > 1 && !query && <nav className="visual-shelves" aria-label="Tipi di bevande">{shelves.map(item => <button key={item.id} aria-pressed={currentShelf?.id === item.id} onClick={() => setShelf(item.id)}>{item.name}</button>)}</nav>}
    <div className="visual-option-grid">{visible.map(option => {
      const enabled = option.enabled !== false;
      const selected = group.defaults.includes(option.id);
      const lastRequired = enabled && available <= Math.max(1, group.min);
      const src = option.photoId ? photo(option.photoId) : group.id === 'size' && photoId ? productPhotoSrc(displayPhotoId({ photoId, categoryId: 'drinks' }, { size: [option.id] })) ?? photo(photoId) : productPhotoSrc(option.id);
      const size = option.name.match(/(\d+)\s*cl/i)?.[1];
      return <article key={option.id} className={`visual-option-tile ${enabled ? '' : 'is-off'}`} aria-label={option.name}>
        <div className="visual-option-photo" title={option.name}>{src ? <img src={src} alt={option.name} loading="lazy" /> : <><FoodIcon id={option.icon ?? 'plate'} size={55} /><small>{option.name}</small></>}
          {size && <span className="visual-option-size">{size} cl</span>}
          {group.id === 'side' && <span className="visual-option-size">{option.id.includes('small') ? 'S' : option.id.includes('large') ? 'L' : 'M'}</span>}
          <button className="visual-default" aria-label={`Preseleziona ${option.name}`} aria-pressed={selected} disabled={!enabled || selected && group.defaults.length <= group.min} onClick={() => onDefaults(selected ? group.defaults.filter(id => id !== option.id) : group.max === 1 ? [option.id] : [...group.defaults.slice(0, Math.max(0, group.max - 1)), option.id])}><CheckCircle2 size={20} /></button>
        </div>
        <div className="visual-yes-no" role="group" aria-label={`Offri ${option.name}`}><button aria-pressed={enabled} onClick={() => onOption(option.id, { enabled: true })}><Check size={15} />Sì</button><button aria-pressed={!enabled} disabled={lastRequired} onClick={() => onOption(option.id, { enabled: false })}><X size={15} />No</button></div>
        <VisualPrice key={option.id} option={option} basePrice={basePrice} onChange={priceCents => onOption(option.id, { priceCents })} />
      </article>;
    })}</div>
    {!visible.length && <p className="editor-empty-hint">Nessun risultato.</p>}
  </div>;
}

function VisualPrice({ option, basePrice, onChange }: { option: Option; basePrice: number; onChange: (value: number) => void }) {
  const amount = option.priceCents;
  const [text, setText] = useState((amount / 100).toFixed(2));
  const [focused, setFocused] = useState(false);
  const display = focused || !Number.isFinite(amount) ? text : (amount / 100).toFixed(2);
  return <div className="visual-supplement"><small>{amount === 0 ? 'Incluso nel prezzo base' : 'Supplemento'}</small><label className="visual-price"><span>{amount < 0 ? '€' : '+ €'}</span><input aria-label={`Supplemento in euro ${option.name}`} inputMode="decimal" disabled={option.enabled === false} value={display} onFocus={() => { setText(display); setFocused(true); }} onBlur={() => setFocused(false)} onChange={event => { const raw = event.target.value; setText(raw); const value = raw.trim() ? Number(raw.replace(',', '.')) : NaN; onChange(Number.isFinite(value) ? Math.round(value * 100) : NaN); }} /></label><small>{Number.isFinite(amount) ? `Totale con questa scelta: ${euro(basePrice + amount)}` : 'Controlla il supplemento'}</small></div>;
}

export function CopyChoices({ groupId, categoryId, targets, selected, copyPrices, onPrices, onChange }: { groupId: string; categoryId?: string; targets: Product[]; selected: string[]; copyPrices: boolean; onPrices: (value: boolean) => void; onChange: (ids: string[]) => void }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState(categoryId === 'drinks' ? 'drinks' : 'kebab');
  const relevant = targets.filter(product => categoryId === 'drinks' ? product.categoryId === 'drinks' : !['drinks', 'desserts', 'fries'].includes(product.categoryId));
  const shown = relevant.filter(product => query ? product.name.toLocaleLowerCase('it').includes(query.toLocaleLowerCase('it')) : product.categoryId === category);
  return <details className="copy-choices"><summary><Copy size={17} />Copia su…{selected.length > 0 && <small>{selected.length}</small>}</summary><div className="copy-choices-body">
    <label className="editor-search"><Search size={17} /><input aria-label={`Cerca prodotti per copiare ${groupId}`} placeholder="Cerca prodotto" value={query} onChange={event => setQuery(event.target.value)} /></label>
    {!query && <nav className="visual-shelves" aria-label="Categorie destinazione">{categories.filter(item => relevant.some(product => product.categoryId === item.id)).map(item => <button key={item.id} aria-pressed={category === item.id} onClick={() => setCategory(item.id)}><FoodIcon id={item.icon} size={20} /><span>{item.name}</span></button>)}</nav>}
    <div className="copy-target-grid">{shown.map(product => <button key={product.id} aria-pressed={selected.includes(product.id)} onClick={() => onChange(selected.includes(product.id) ? selected.filter(id => id !== product.id) : [...selected, product.id])}>{photo(product.photoId) ? <img src={photo(product.photoId)!} alt="" loading="lazy" /> : <FoodIcon id="plate" size={35} />}<span>{product.name}</span><span className="copy-target-check">{selected.includes(product.id) && <Check size={15} />}</span></button>)}</div>
    {!shown.length && <p className="editor-empty-hint">Nessun prodotto.</p>}
    <label className="copy-prices"><input type="checkbox" checked={copyPrices} onChange={event => onPrices(event.target.checked)} />Copia anche i prezzi</label><small className="copy-included-note">Gli inclusi mantengono i supplementi del menù.</small>
    {selected.length > 0 && <div className="copy-staged" role="status"><CheckCircle2 size={17} />{selected.length} prodotti all’applicazione<button className="text-button" onClick={() => onChange([])}>Annulla</button></div>}
  </div></details>;
}
