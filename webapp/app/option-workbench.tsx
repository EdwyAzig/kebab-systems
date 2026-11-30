'use client';

import { useState } from 'react';
import type { ReactNode } from 'react';
import { Check, ChevronDown, Plus, SlidersHorizontal, Trash2, Wheat, Copy, Search, X, ChevronUp, ChevronsUpDown } from 'lucide-react';
import { allergens, products } from '../lib/catalog';
import type { Option, OptionGroup, ProductOverride, Settings } from '../lib/catalog';
import { catalogProducts, euro } from '../lib/catalog';
import { restaurantDrinkAvailable } from '../lib/drink-availability';
import { groupKinds, groupIcon, initialSelections, isFixedGroup, newOptionGroup, optionIcons } from '../lib/option-config';
import type { GroupKind } from '../lib/option-config';
import FoodIcon from './ui/food-icon';
import { FriesPackagingPicker, VisualOptions } from './visual-option-settings';
import type { FriesPackaging } from '../lib/menu-editing';

const normalize = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

export default function OptionSettings({ value, categoryId, settings, friesPackaging, onPackaging, renderCopy, onChange }: { value: ProductOverride; categoryId?: string; settings: Settings; friesPackaging: FriesPackaging; onPackaging: (value: FriesPackaging) => void; renderCopy: (groupId: string) => ReactNode; onChange: (value: ProductOverride) => void }) {
  const [selectedGroup, setSelectedGroup] = useState(value.optionGroups.find(group => group.enabled !== false)?.id ?? value.optionGroups[0]?.id ?? '');
  const [query, setQuery] = useState('');
  const [addingGroup, setAddingGroup] = useState(false);
  const [detailGroup, setDetailGroup] = useState('');
  const groupIndex = Math.max(0, value.optionGroups.findIndex(group => group.id === selectedGroup));
  const group = value.optionGroups[groupIndex];
  const supportsPhotos = group && (['side', 'drink'].includes(group.id) || categoryId === 'drinks' && group.id === 'size');
  const showPhotos = supportsPhotos && detailGroup !== group.id;
  const sold = (item: OptionGroup, option: Option) => item.id !== 'drink' || restaurantDrinkAvailable(option, settings, catalogProducts(settings));
  const visibleOptions = group?.options.filter(option => sold(group, option)) ?? [];
  const available = visibleOptions.filter(option => option.enabled !== false);
  const missingKinds = groupKinds.filter(([id]) => !value.optionGroups.some(group => group.id === id));

  function change(groups: OptionGroup[]) {
    const menuPhoto = value.menuPhoto && { ...value.menuPhoto };
    if (menuPhoto) for (const kind of ['side', 'drink'] as const) if (!groups.some(group => group.id === kind && group.options.some(option => option.id === menuPhoto[kind]))) menuPhoto[kind] = null;
    onChange({ ...value, allergensConfirmed: false, optionGroups: groups, ...(menuPhoto ? { menuPhoto } : {}) });
  }
  function updateGroup(index: number, patch: Partial<OptionGroup>) {
    const updated = { ...value.optionGroups[index], ...patch };
    updated.defaults = initialSelections([updated])[updated.id];
    change(value.optionGroups.map((item, i) => i === index ? updated : item));
  }
  function updateOption(index: number, optionIndex: number, patch: Partial<Option>) {
    updateGroup(index, { options: value.optionGroups[index].options.map((item, i) => i === optionIndex ? { ...item, ...patch } : item) });
  }
  function addOption(index: number, original?: Option) {
    const current = value.optionGroups[index];
    const option: Option = original ? { ...structuredClone(original), id: `option-${crypto.randomUUID()}`, name: `${original.name.slice(0, 52)} (copia)` } : {
      id: `option-${crypto.randomUUID()}`, name: current.id === 'vegetables' ? 'Nuova verdura' : current.id === 'size' ? 'Nuovo formato' : 'Nuova scelta', icon: groupIcon(current.id), priceCents: 0, allergens: [], enabled: true,
    };
    updateGroup(index, { options: [...current.options, option], max: current.max > 1 && current.max === current.options.length ? Math.min(40, current.max + 1) : current.max });
    setQuery('');
  }
  function addGroup(kind: GroupKind) {
    const template = ['side', 'drink'].includes(kind) ? products.find(product => product.id === 'wrap-classic')?.optionGroups.find(group => group.id === kind) : undefined;
    change([...value.optionGroups, template ? structuredClone(template) : newOptionGroup(kind)]); setSelectedGroup(kind); setAddingGroup(false); setQuery('');
  }
  function reorderGroup(offset: number) {
    const groups = [...value.optionGroups];
    [groups[groupIndex], groups[groupIndex + offset]] = [groups[groupIndex + offset], groups[groupIndex]];
    change(groups);
  }
  function search(text: string) {
    setQuery(text);
    const firstMatch = value.optionGroups.find(group => group.options.some(option => sold(group, option) && normalize(option.name).includes(normalize(text))));
    if (text.trim() && firstMatch) setSelectedGroup(firstMatch.id);
  }
  function normalAndMaxi() {
    const normal = group.options.find(option => ['medium', 'normal'].includes(option.id));
    const maxi = group.options.find(option => ['large', 'maxi'].includes(option.id));
    const normalId = normal?.id ?? 'normal'; const maxiId = maxi?.id ?? 'maxi';
    updateGroup(groupIndex, { enabled: true, min: 1, max: 1, defaults: [normalId], options: [
      { id: normalId, priceCents: 0, allergens: [], ...normal, name: 'Normale', enabled: true, icon: 'kebab' },
      { id: maxiId, priceCents: 200, allergens: [], ...maxi, name: 'Maxi', enabled: true, icon: 'kebab' },
    ] });
  }
  return <div className={`option-workbench ${categoryId === 'drinks' && value.optionGroups.length === 1 && showPhotos ? 'simple-drink-options' : ''}`}>
    <div className="options-toolbar"><label className="editor-search"><Search size={18} /><input aria-label="Cerca tra le opzioni" placeholder="Cerca un ingrediente o una scelta" value={query} onChange={event => search(event.target.value)} />{query && <button onClick={() => setQuery('')} aria-label="Svuota ricerca opzioni"><X size={16} /></button>}</label><button className="secondary" disabled={!missingKinds.length} onClick={() => setAddingGroup(!addingGroup)} aria-expanded={addingGroup}><Plus size={17} /><span>Sezione</span></button></div>
    <nav className="option-group-nav" aria-label="Gruppi di opzioni">{value.optionGroups.map(item => <button key={item.id} className={group?.id === item.id ? 'selected' : ''} aria-pressed={group?.id === item.id} onClick={() => { setSelectedGroup(item.id); setQuery(''); }}><FoodIcon id={groupIcon(item.id)} size={25} /><span>{groupKinds.find(([id]) => id === item.id)?.[1] ?? item.name}</span><small>{item.enabled === false ? 'Off' : item.options.filter(option => option.enabled !== false && sold(item, option)).length}</small></button>)}</nav>
    {(addingGroup || !group) && <div className="group-add-picker"><h3>Aggiungi una sezione</h3><div>{missingKinds.map(([id, name, icon]) => <button key={id} onClick={() => addGroup(id)}><FoodIcon id={icon} size={28} /><span>{name}</span><Plus size={15} /></button>)}</div></div>}
    {group && <section className="group-workspace" aria-label={`Modifica ${group.name}`}>
      <header className="group-workspace-heading"><span className="group-workspace-icon"><FoodIcon id={groupIcon(group.id)} size={30} /></span><div><label className="sr-only" htmlFor={`group-name-${group.id}`}>Nome sezione {group.id}</label><input id={`group-name-${group.id}`} value={group.name} maxLength={60} onChange={event => updateGroup(groupIndex, { name: event.target.value })} /><small>{group.enabled === false ? 'Nascosta al cliente' : isFixedGroup(group) ? 'Inclusa nella ricetta, senza selettore' : `${available.length} scelte disponibili`}</small></div><label className="compact-switch"><input type="checkbox" aria-label={`Offri sezione ${group.name}`} checked={group.enabled !== false} onChange={event => updateGroup(groupIndex, { enabled: event.target.checked })} /><span /></label></header>
      {group.id === 'side' && <FriesPackagingPicker value={friesPackaging} onChange={onPackaging} />}
      {group.id === 'size' && categoryId !== 'drinks' && <div className="group-presets"><button aria-pressed={group.enabled === false} onClick={() => updateGroup(groupIndex, { enabled: false })}>Formato unico</button><button onClick={normalAndMaxi}>Normale e Maxi</button></div>}
      {group.enabled !== false ? <>
        <div className="group-selection-rules"><label><input type="checkbox" checked={group.min > 0} onChange={event => updateGroup(groupIndex, { min: event.target.checked ? 1 : 0 })} />Scelta obbligatoria</label><details><summary><SlidersHorizontal size={15} />Limiti<ChevronDown size={14} /></summary><div><label>Minimo<input type="number" min="0" max={Math.min(group.max, available.length)} value={group.min} aria-label={`Minimo ${group.id}`} onChange={event => updateGroup(groupIndex, { min: Math.max(0, Math.min(Number(event.target.value), group.max, available.length)) })} /></label><label>Massimo<input type="number" min={Math.max(1, group.min)} max="40" value={group.max} aria-label={`Massimo ${group.id}`} onChange={event => updateGroup(groupIndex, { max: Math.max(1, group.min, Math.min(40, Number(event.target.value))) })} /></label></div></details></div>
        {group.id === 'drink' && <p className="drink-availability-help">Solo bevande e formati venduti dal locale. Per riattivarli, modifica la loro scheda in Gestione → Bevande. I prezzi qui sono supplementi al prezzo base di {euro(value.priceCents)}.</p>}
        {group.id === 'extras' && <button className="text-button free-extras" onClick={() => updateGroup(groupIndex, { options: group.options.map(option => ({ ...option, priceCents: 0 })) })}><Check size={15} />Tutti gratuiti</button>}
        {supportsPhotos && <div className="visual-view-switch"><button aria-pressed={showPhotos} onClick={() => setDetailGroup('')}>Foto</button><button aria-pressed={!showPhotos} onClick={() => setDetailGroup(group.id)}><SlidersHorizontal size={15} />Dettagli</button></div>}
        {showPhotos ? <VisualOptions group={{ ...group, options: visibleOptions }} photoId={value.photoId} basePrice={value.priceCents} query={query} onOption={(id, patch) => updateOption(groupIndex, group.options.findIndex(option => option.id === id), patch)} onDefaults={defaults => updateGroup(groupIndex, { defaults })} /> : <>
        <div className="option-list-labels"><span>Nome della scelta</span><span>Supplemento</span></div>
        <div className="option-edit-list">{group.options.map((option, optionIndex) => {
          if (!sold(group, option) || query && !normalize(option.name).includes(normalize(query))) return null;
          const selected = group.defaults.includes(option.id);
          const lastRequired = option.enabled !== false && available.length <= Math.max(1, group.min);
          return <article className={`option-edit-card ${option.enabled === false ? 'option-is-off' : ''}`} key={option.id}>
            <div className="option-inline-row"><FoodIcon id={option.icon ?? option.id} size={28} /><div className="option-quick-fields"><label><span className="sr-only">Nome opzione {option.name}</span><input aria-label={`Nome opzione ${option.name}`} maxLength={60} value={option.name} onChange={event => updateOption(groupIndex, optionIndex, { name: event.target.value })} /></label><OptionPrice key={option.id} option={option} onChange={priceCents => updateOption(groupIndex, optionIndex, { priceCents })} /></div></div>
            <details className="option-detail-menu"><summary className="option-row-summary"><small>{option.enabled === false ? 'Non disponibile' : selected ? 'Inclusa di base' : 'A scelta'}</small><span>Dettagli</span><ChevronDown size={15} /></summary>
            <div className="option-detail-content"><div className="option-state-controls"><label><input type="checkbox" checked={option.enabled !== false} disabled={lastRequired} onChange={event => updateOption(groupIndex, optionIndex, { enabled: event.target.checked })} />Disponibile</label><label><input type={group.max === 1 && group.min > 0 ? 'radio' : 'checkbox'} name={`${group.id}-default`} aria-label={`Preseleziona ${option.name}`} checked={selected} disabled={option.enabled === false || (group.max !== 1 && selected && group.defaults.length <= group.min)} onChange={() => updateGroup(groupIndex, { defaults: group.max === 1 ? (selected && group.min === 0 ? [] : [option.id]) : selected ? group.defaults.filter(id => id !== option.id) : [...group.defaults.filter(id => id !== option.id).slice(0, Math.max(0, group.max - 1)), option.id] })} />Inclusa di base</label></div>
              <details className="option-icon-choices"><summary><FoodIcon id={option.icon ?? option.id} size={20} />Cambia icona<ChevronDown size={14} /></summary><div>{optionIcons.map(([id, name]) => <button key={id} aria-label={`Icona ${name} per ${option.name}`} aria-pressed={option.icon === id} onClick={() => updateOption(groupIndex, optionIndex, { icon: id })}><FoodIcon id={id} size={27} /><span>{name}</span></button>)}</div></details>
              <details className="option-allergen-choices"><summary><Wheat size={17} />Allergeni<span>{option.allergens.length || 'Nessuno indicato'}</span><ChevronDown size={14} /></summary><div>{allergens.map(([id, label]) => <label key={id}><input type="checkbox" checked={option.allergens.includes(id)} onChange={() => updateOption(groupIndex, optionIndex, { allergens: option.allergens.includes(id) ? option.allergens.filter(item => item !== id) : [...option.allergens, id] })} />{label}</label>)}</div></details>
              <div className="option-row-actions"><button className="text-button" disabled={group.options.length >= 40} onClick={() => addOption(groupIndex, option)}><Copy size={16} />Duplica</button><button className="text-button danger-text" disabled={lastRequired} onClick={() => updateGroup(groupIndex, { options: group.options.filter(item => item.id !== option.id), defaults: group.defaults.filter(id => id !== option.id) })}><Trash2 size={16} />Elimina</button></div>
            </div></details>
          </article>;
        })}</div>
        {query && !visibleOptions.some(option => normalize(option.name).includes(normalize(query))) && <div className="options-empty"><Search size={24} /><p>Nessuna scelta trovata in questa sezione.</p><button className="text-button" onClick={() => setQuery('')}>Mostra tutte le scelte</button></div>}
        <button className="secondary option-add-row" disabled={group.options.length >= 40} onClick={() => addOption(groupIndex)}><Plus size={18} />{group.id === 'size' ? 'Aggiungi formato' : group.id === 'vegetables' ? 'Aggiungi ingrediente' : 'Aggiungi scelta'}</button>
        </>}
      </> : <div className="group-is-off"><FoodIcon id={groupIcon(group.id)} size={42} /><strong>Questa sezione è disattivata</strong><p>Le scelte restano qui. Riattivala per mostrarle al cliente.</p><button className="secondary" onClick={() => updateGroup(groupIndex, { enabled: true })}>Riattiva sezione</button></div>}
      {renderCopy(group.id)}
      <footer className="group-order-tools"><span><ChevronsUpDown size={15} />Ordine nel prodotto</span><button aria-label="Sposta sezione prima" disabled={groupIndex === 0} onClick={() => reorderGroup(-1)}><ChevronUp size={17} /></button><button aria-label="Sposta sezione dopo" disabled={groupIndex === value.optionGroups.length - 1} onClick={() => reorderGroup(1)}><ChevronDown size={17} /></button></footer>
    </section>}
  </div>;
}

function OptionPrice({ option, onChange }: { option: Option; onChange: (cents: number) => void }) {
  const [text, setText] = useState((option.priceCents / 100).toFixed(2));
  const [focused, setFocused] = useState(false);
  const display = focused ? text : Number.isFinite(option.priceCents) ? (option.priceCents / 100).toFixed(2) : text;
  return <label className="option-money"><span>€</span><input aria-label={`Supplemento in euro ${option.name}`} inputMode="decimal" value={display} onFocus={() => { setText(display); setFocused(true); }} onBlur={() => setFocused(false)} onChange={event => { const raw = event.target.value; setText(raw); const number = raw.trim() ? Number(raw.replace(',', '.')) : NaN; onChange(Number.isFinite(number) ? Math.round(number * 100) : NaN); }} /></label>;
}
