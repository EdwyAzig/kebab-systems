'use client';

import { useState } from 'react';
import { Check, Plus, Search, Utensils } from 'lucide-react';
import { catalogProducts, categories, configuredProduct, euro } from '../lib/catalog';
import type { Option, OptionGroup, Product, Settings } from '../lib/catalog';
import { addMeal, buildMeal, includedChoices, mealChoices, menuPhotoSelections } from '../lib/meal-builder';
import type { MealDraft } from '../lib/meal-builder';
import { initialSelections } from '../lib/option-config';
import { accompanimentPhoto } from '../lib/kebab-preview';
import { photo } from '../lib/photos';
import { drinkShelves } from '../lib/drink-shelves';
import Modal from './ui/modal';
import FoodIcon from './ui/food-icon';
import ProductBoard from './product-preview';
import MenuPhotoPicker from './menu-photo-picker';
import './meal-creator.css';

export default function MealCreator({ settings, onClose, onCreate }: { settings: Settings; onClose: () => void; onCreate: (settings: Settings) => void }) {
  const [step, setStep] = useState(0);
  const [category, setCategory] = useState('pizza');
  const [query, setQuery] = useState('');
  const [draft, setDraft] = useState<MealDraft>({ sourceId: '', name: '', priceCents: 0, sides: [], drinks: [], supplements: {}, menuPhoto: { side: null, drink: null } });
  const [price, setPrice] = useState('');
  const [manualPrice, setManualPrice] = useState(false);
  const [error, setError] = useState('');
  const products = catalogProducts(settings).filter(product => !['menus', 'drinks'].includes(product.categoryId));
  const choices = { side: mealChoices(settings, 'side'), drink: mealChoices(settings, 'drink') };
  const source = configuredProduct(settings, draft.sourceId);
  const total = (source?.priceCents ?? 0) + (['side', 'drink'] as const).reduce((sum, kind) => {
    const ids = kind === 'side' ? draft.sides : draft.drinks;
    const selected = choices[kind].filter(option => ids.includes(option.id));
    return sum + (selected.length ? Math.min(...selected.map(option => option.priceCents)) : 0);
  }, 0);
  const priceCents = manualPrice ? Math.round(Number(price.replace(',', '.')) * 100) : total;
  const currentDraft = { ...draft, priceCents };
  let meal: ReturnType<typeof buildMeal> | undefined;
  let issue = '';
  try { if (source) meal = buildMeal(settings, currentDraft); } catch (error) { issue = error instanceof Error ? error.message : 'Controlla il menù.'; }
  const groups = (['side', 'drink'] as const).flatMap(kind => {
    const group = includedChoices(choices[kind], kind === 'side' ? draft.sides : draft.drinks, draft.supplements);
    return group ? [{ ...group, id: kind }] : [];
  });
  const preview: Product | undefined = source ? { ...source, ...meal, id: 'meal-preview', categoryId: 'menus', name: draft.name || source.name, optionGroups: meal?.optionGroups ?? [...source.optionGroups.filter(group => !['side', 'drink'].includes(group.id)), ...groups], menuPhoto: draft.menuPhoto } : undefined;
  function selectSource(id: string) {
    const product = configuredProduct(settings, id)!;
    setDraft({ sourceId: id, name: `Menù ${product.name}`.slice(0, 80), priceCents: product.priceCents, sides: [], drinks: [], supplements: {}, menuPhoto: { side: null, drink: null } });
    setManualPrice(false); setPrice(''); setError(''); setStep(1);
  }
  function toggle(kind: 'side' | 'drink', id: string) {
    const key = kind === 'side' ? 'sides' : 'drinks';
    const ids = draft[key].includes(id) ? draft[key].filter(item => item !== id) : [...draft[key], id];
    setDraft({ ...draft, [key]: ids, menuPhoto: { ...draft.menuPhoto, [kind]: ids.includes(draft.menuPhoto[kind] ?? '') ? draft.menuPhoto[kind] : ids[0] ?? null } });
    setError('');
  }
  function create() {
    try { const next = addMeal(settings, `custom-${crypto.randomUUID()}`, buildMeal(settings, currentDraft)); onCreate(next); }
    catch (error) { setError(error instanceof Error ? error.message : 'Controlla il menù.'); }
  }
  const shown = products.filter(product => query.trim() ? settings.products[product.id].name.toLocaleLowerCase('it').includes(query.trim().toLocaleLowerCase('it')) : product.categoryId === category);
  return <Modal title="Crea un menù" icon={Utensils} wide className="meal-creator" onClose={onClose}><div className="meal-creator-shell">
    <nav className="meal-steps" aria-label="Creazione del menù">{['Prodotto', 'Abbinamenti', 'Foto e riepilogo'].map((label, index) => <button key={label} type="button" aria-current={step === index ? 'step' : undefined} disabled={index > 0 && !source || index === 2 && !meal} onClick={() => { setStep(index); setError(''); }}><span>{index + 1}</span>{label}</button>)}</nav>
    <div className={`meal-creator-body ${step === 0 ? 'is-source' : ''}`}><main className="meal-creator-main">
      {step === 0 ? <><h3>Da quale prodotto partiamo?</h3><p>La ricetta e la foto vengono copiate dal tuo prodotto. Potrai modificarle nella nuova scheda.</p><label className="editor-search"><Search size={18} /><input autoFocus aria-label="Cerca il prodotto del nuovo menù" placeholder="Cerca pizza, piatto, panino…" value={query} onChange={event => setQuery(event.target.value)} /></label>{!query && <nav className="visual-shelves" aria-label="Categoria del prodotto di partenza">{categories.filter(category => products.some(product => product.categoryId === category.id)).map(item => <button key={item.id} aria-pressed={category === item.id} onClick={() => setCategory(item.id)}><FoodIcon id={item.icon} size={21} />{item.name}</button>)}</nav>}<div className="meal-source-grid">{shown.map(product => { const item = configuredProduct(settings, product.id)!; return <button key={item.id} onClick={() => selectSource(item.id)}><ProductBoard product={item} selections={{ ...initialSelections(item.optionGroups), side: [], drink: [] }} /><span><strong>{item.name}</strong><small>{euro(item.priceCents)}</small></span><Plus size={19} /></button>; })}</div>{!shown.length && <p>Nessun prodotto trovato. Crealo prima in Gestione con Prodotto tuo.</p>}</> : <>
        {step === 1 ? <><h3>Cosa comprende il menù?</h3><p>Seleziona solo le scelte consentite. Il prezzo comprende un abbinamento per sezione; i formati più cari aggiungono solo la differenza.</p><label className="field">Nome del menù<input maxLength={80} value={draft.name} onChange={event => setDraft({ ...draft, name: event.target.value })} /></label>
          {(['side', 'drink'] as const).map(kind => <MealChoices key={kind} kind={kind} options={choices[kind]} selected={kind === 'side' ? draft.sides : draft.drinks} group={groups.find(group => group.id === kind)} onToggle={id => toggle(kind, id)} onSupplement={(id, value) => setDraft({ ...draft, supplements: { ...draft.supplements, [id]: value } })} />)}
        </> : <><h3>Componi la foto del menù</h3><MenuPhotoPicker value={draft.menuPhoto} groups={groups} onChange={menuPhoto => setDraft({ ...draft, menuPhoto })} /><div className="meal-review"><h4>{draft.name}</h4><p>{source?.name}</p>{groups.map(group => <p key={group.id}><strong>{group.id === 'side' ? 'Contorno incluso' : 'Bevanda inclusa'}:</strong> {group.options.map(option => `${option.name}${option.priceCents ? ` (+${euro(option.priceCents)})` : ''}`).join(', ')}</p>)}<small>Ricetta, extra e allergeni copiati dal prodotto. Verifica gli allergeni nella scheda prima di vendere.</small></div></>}
        <label className="field meal-total">Prezzo del menù completo<span><input aria-label="Prezzo del menù completo in euro" inputMode="decimal" value={manualPrice ? price : (total / 100).toFixed(2)} onChange={event => { setPrice(event.target.value); setManualPrice(true); }} /> €</span><small>Include prodotto e abbinamenti base. I supplementi si aggiungono una sola volta.</small></label>
      </>}
    </main>{preview && step > 0 && <aside className="meal-live-preview"><span>Foto della scheda</span><ProductBoard product={preview} selections={menuPhotoSelections(preview)} /><h3>{draft.name}</h3><strong>{Number.isFinite(priceCents) ? euro(priceCents) : 'Controlla il prezzo'}</strong><small>Composizione illustrativa · anteprima in tempo reale</small></aside>}</div>
    <footer className="meal-creator-footer"><div>{(error || step > 0 && issue) ? <p role="alert" className="error-text">{error || issue}</p> : <small>La nuova voce sarà nella bozza. Poi premi Salva modifiche.</small>}</div>{step > 0 && <button className="secondary" onClick={() => setStep(step - 1)}>Indietro</button>}{step === 1 && <button className="primary" disabled={!meal} onClick={() => setStep(2)}>Continua</button>}{step === 2 && <button className="primary" disabled={!meal} onClick={create}><Check size={18} />Aggiungi menù</button>}</footer>
  </div></Modal>;
}

function MealChoices({ kind, options, selected, group, onToggle, onSupplement }: { kind: 'side' | 'drink'; options: Option[]; selected: string[]; group?: OptionGroup; onToggle: (id: string) => void; onSupplement: (id: string, value: number) => void }) {
  const [query, setQuery] = useState('');
  const [shelf, setShelf] = useState('soft');
  const shelves = kind === 'drink' ? drinkShelves(options) : [];
  const current = shelves.find(item => item.id === shelf) ?? shelves[0];
  const visibleIds = new Set(current?.items.flatMap(item => item.sizes.map(option => option.id)));
  const visible = options.filter(option => query ? option.name.toLocaleLowerCase('it').includes(query.toLocaleLowerCase('it')) : !shelves.length || visibleIds.has(option.id));
  return <section className="meal-inclusions"><header><h4>{kind === 'side' ? 'Contorno' : 'Bevanda'}</h4><span>{selected.length ? `${selected.length} scelte · incluso` : 'Non incluso'}</span></header>
    {kind === 'drink' && options.length > 0 && <><label className="editor-search"><Search size={18} /><input aria-label="Cerca una bevanda da includere" placeholder="Cerca una bevanda" value={query} onChange={event => setQuery(event.target.value)} /></label>{!query && <nav className="visual-shelves" aria-label="Bevande da includere">{shelves.map(item => <button key={item.id} aria-pressed={current?.id === item.id} onClick={() => setShelf(item.id)}>{item.name}</button>)}</nav>}</>}
    {selected.length > 0 && <div className="meal-selected-choices">{options.filter(option => selected.includes(option.id)).map(option => <button key={option.id} aria-label={`Rimuovi dagli inclusi ${option.name}`} onClick={() => onToggle(option.id)}><Check size={14} />{option.name}<span>×</span></button>)}</div>}
    {!options.length && <p>Nessuna scelta venduta dal locale. Attivala in Gestione per aggiungerla qui.</p>}
    <div className="meal-choice-grid">{visible.map(option => {
      const active = selected.includes(option.id);
      const supplement = group?.options.find(item => item.id === option.id)?.priceCents ?? 0;
      return <article key={option.id} className={active ? 'selected' : ''}><button aria-pressed={active} aria-label={`Includi ${option.name}`} onClick={() => onToggle(option.id)}><img src={option.photoId ? photo(option.photoId) ?? accompanimentPhoto(option.id, kind) : accompanimentPhoto(option.id, kind)} alt="" /><strong>{option.name}</strong><span className="meal-choice-check">{active ? <Check size={16} /> : <Plus size={16} />}</span></button>{active && <MealSupplement name={option.name} value={supplement} onChange={value => onSupplement(option.id, value)} />}</article>;
    })}</div>{!visible.length && options.length > 0 && <p>Nessuna bevanda trovata.</p>}
  </section>;
}

function MealSupplement({ name, value, onChange }: { name: string; value: number; onChange: (value: number) => void }) {
  const [text, setText] = useState('');
  const [focused, setFocused] = useState(false);
  const display = focused ? text : Number.isFinite(value) ? (value / 100).toFixed(2) : '';
  return <label className="meal-supplement"><span>Supplemento</span><span>+ <input aria-label={`Supplemento ${name}`} inputMode="decimal" value={display} onFocus={() => { setText(display); setFocused(true); }} onBlur={() => setFocused(false)} onChange={event => { setText(event.target.value); onChange(event.target.value.trim() ? Math.round(Number(event.target.value.replace(',', '.')) * 100) : NaN); }} /> €</span></label>;
}
