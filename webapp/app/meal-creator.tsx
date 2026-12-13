'use client';

import { useEffect, useRef, useState } from 'react';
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
  const [{ step, direction }, setNavigation] = useState<{ step: number; direction: 'forward' | 'backward' | null }>({ step: 0, direction: null });
  function goToStep(next: number) {
    setNavigation(current => current.step === next ? current : { step: next, direction: next > current.step ? 'forward' : 'backward' });
  }
  const [category, setCategory] = useState(() => catalogProducts(settings).find(product => !['menus', 'drinks'].includes(product.categoryId))?.categoryId ?? 'pizza');
  const [query, setQuery] = useState('');
  const [draft, setDraft] = useState<MealDraft>({ sourceId: '', name: '', priceCents: 0, sides: [], drinks: [], supplements: {}, menuPhoto: { side: null, drink: null } });
  const [price, setPrice] = useState('');
  const [manualPrice, setManualPrice] = useState(false);
  const [error, setError] = useState('');
  const mainRef = useRef<HTMLElement>(null);
  useEffect(() => { mainRef.current?.scrollTo({ top: 0 }); mainRef.current?.parentElement?.scrollTo({ top: 0 }); if (step > 0) mainRef.current?.focus(); }, [step]);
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
    setManualPrice(false); setPrice(''); setError(''); goToStep(1);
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
  function preset(includeSide: boolean) {
    const side = includeSide ? choices.side[0]?.id : undefined;
    const drink = choices.drink[0]?.id;
    setDraft({ ...draft, sides: side ? [side] : [], drinks: drink ? [drink] : [], menuPhoto: { side: side ?? null, drink: drink ?? null } });
  }
  const shown = products.filter(product => query.trim() ? settings.products[product.id].name.toLocaleLowerCase('it').includes(query.trim().toLocaleLowerCase('it')) : product.categoryId === category);
  return <Modal title="Crea un menù" icon={Utensils} wide className="meal-creator" onClose={onClose}><div className="meal-creator-shell">
    <nav className="meal-steps" aria-label="Creazione del menù">{['Prodotto', 'Abbinamenti', 'Prezzo', 'Anteprima'].map((label, index) => <button key={label} type="button" aria-current={step === index ? 'step' : undefined} disabled={index > 0 && !source || index > 1 && !meal} onClick={() => { goToStep(index); setError(''); }}><span>{index + 1}</span>{label}</button>)}</nav>
    <div className={`meal-creator-body ${step === 0 ? 'is-source' : ''}`}><main ref={mainRef} tabIndex={-1} className="meal-creator-main"><div key={step} data-direction={direction ?? undefined} className="meal-step-content">
      {step === 0 ? <><h3>Da quale prodotto partiamo?</h3><p>La ricetta e la foto vengono copiate dal tuo prodotto. Potrai modificarle nella nuova scheda.</p><label className="editor-search"><Search size={18} /><input autoFocus aria-label="Cerca il prodotto del nuovo menù" placeholder="Cerca pizza, piatto, panino…" value={query} onChange={event => setQuery(event.target.value)} /></label>{!query && <nav className="visual-shelves" aria-label="Categoria del prodotto di partenza">{categories.filter(category => products.some(product => product.categoryId === category.id)).map(item => <button key={item.id} aria-pressed={category === item.id} onClick={() => setCategory(item.id)}><FoodIcon id={item.icon} size={21} />{item.name}</button>)}</nav>}<div className="meal-source-grid">{shown.map(product => { const item = configuredProduct(settings, product.id)!; return <button key={item.id} onClick={() => selectSource(item.id)}><ProductBoard product={item} selections={{ ...initialSelections(item.optionGroups), side: [], drink: [] }} /><span><strong>{item.name}</strong><small>{euro(item.priceCents)}</small></span><Plus size={19} /></button>; })}</div>{!shown.length && <p>Nessun prodotto trovato. Crealo prima in Gestione con Prodotto tuo.</p>}</> : <>
        {step === 1 ? <><h3>Cosa comprende il menù?</h3><p>Scegli cosa può ordinare il cliente. Per ogni sezione inclusa dovrà scegliere un solo abbinamento. Prezzi e supplementi si impostano nel prossimo passaggio.</p><div className="meal-presets"><span>Parti da una combinazione</span><button className="secondary" onClick={() => preset(true)} disabled={!choices.side.length && !choices.drink.length}>Contorno e bevanda</button><button className="secondary" onClick={() => preset(false)} disabled={!choices.drink.length}>Solo bevanda</button></div>
          {(['side', 'drink'] as const).map(kind => <MealChoices key={kind} kind={kind} options={choices[kind]} selected={kind === 'side' ? draft.sides : draft.drinks} group={groups.find(group => group.id === kind)} onToggle={id => toggle(kind, id)} />)}
        </> : step === 2 ? <><h3>Un prezzo chiaro, prima di tutto.</h3><p>Il prezzo proposto somma il prodotto e la scelta meno cara di ogni sezione. Puoi cambiarlo e decidere i supplementi.</p><label className="field">Nome del menù<input maxLength={80} value={draft.name} onChange={event => setDraft({ ...draft, name: event.target.value })} /></label><div className="meal-price-breakdown"><div><span>{source?.name}</span><strong>{euro(source?.priceCents ?? 0)}</strong></div>{(['side', 'drink'] as const).map(kind => { const selected = choices[kind].filter(option => (kind === 'side' ? draft.sides : draft.drinks).includes(option.id)); return selected.length > 0 && <div key={kind}><span>{kind === 'side' ? 'Contorno base' : 'Bevanda base'}</span><strong>{euro(Math.min(...selected.map(option => option.priceCents)))}</strong></div>; })}<div className="meal-price-total"><span>Prezzo proposto</span><strong>{euro(total)}</strong></div></div><label className="field meal-total">Prezzo del menù prima dei supplementi<span><input aria-label="Prezzo del menù completo in euro" inputMode="decimal" value={manualPrice ? price : (total / 100).toFixed(2)} onChange={event => { setPrice(event.target.value); setManualPrice(true); }} /> €</span><small>I supplementi delle scelte si aggiungono una sola volta.</small></label>{manualPrice && <button className="text-button" onClick={() => { setManualPrice(false); setPrice(''); }}>Ripristina prezzo proposto · {euro(total)}</button>}<h4 className="meal-supplements-title">Scelte incluse e supplementi</h4>{groups.map(group => <section key={group.id} className="meal-price-options"><h4>{group.id === 'side' ? 'Contorno · una scelta obbligatoria' : 'Bevanda · una scelta obbligatoria'}</h4>{group.options.map(option => <div key={option.id}><span>{option.name}<small>{option.priceCents === 0 ? 'Incluso nel prezzo' : Number.isFinite(option.priceCents) ? `Totale con questa scelta: ${euro(priceCents + option.priceCents)}` : 'Controlla il supplemento'}</small></span><MealSupplement name={option.name} value={option.priceCents} onChange={value => setDraft({ ...draft, supplements: { ...draft.supplements, [option.id]: value } })} /></div>)}</section>)}</> : <><h3>Così lo vedrà il cliente.</h3><p>La foto è illustrativa e indipendente dalle scelte disponibili. Puoi mostrare una bevanda e consentirne più di una nel menù.</p><MenuPhotoPicker value={draft.menuPhoto} groups={groups} onChange={menuPhoto => setDraft({ ...draft, menuPhoto })} /><div className="meal-review"><span className="meal-review-kicker">RIEPILOGO PRIMA DI AGGIUNGERE</span><h4>{draft.name} · {euro(priceCents)}</h4><p>Prodotto di partenza: {source?.name}</p>{groups.map(group => <p key={group.id}><strong>{group.id === 'side' ? 'Contorno · una scelta' : 'Bevanda · una scelta'}:</strong> {group.options.map(option => `${option.name}${option.priceCents ? ` (+${euro(option.priceCents)})` : ' (incluso)'}`).join(', ')}</p>)}<small>Ricetta indipendente dall’originale. Verifica gli allergeni nella nuova scheda prima di vendere. La voce viene aggiunta alla bozza, poi devi salvare le modifiche.</small></div></>}
      </>}
    </div></main>{preview && step > 0 && <aside className="meal-live-preview"><span>Foto della scheda</span><ProductBoard product={preview} selections={menuPhotoSelections(preview)} /><h3>{draft.name}</h3><strong>{Number.isFinite(priceCents) ? euro(priceCents) : 'Controlla il prezzo'}</strong><small>Composizione illustrativa · anteprima in tempo reale</small></aside>}</div>
    <footer className="meal-creator-footer"><div>{(error || step > 0 && issue) ? <p role="alert" className="error-text">{error || issue}</p> : <small>Passaggio {step + 1} di 4 · La nuova voce sarà nella bozza.</small>}</div>{step > 0 && <button className="secondary" onClick={() => goToStep(step - 1)}>Indietro</button>}{step > 0 && step < 3 && <button className="primary" disabled={!meal} onClick={() => goToStep(step + 1)}>{step === 1 ? 'Imposta prezzo' : 'Controlla anteprima'}</button>}{step === 3 && <button className="primary" disabled={!meal} onClick={create}><Check size={18} />Aggiungi alla bozza</button>}</footer>
  </div></Modal>;
}

function MealChoices({ kind, options, selected, group, onToggle }: { kind: 'side' | 'drink'; options: Option[]; selected: string[]; group?: OptionGroup; onToggle: (id: string) => void }) {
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
      return <article key={option.id} className={active ? 'selected' : ''}><button aria-pressed={active} aria-label={`Includi ${option.name}`} onClick={() => onToggle(option.id)}><img src={option.photoId ? photo(option.photoId) ?? accompanimentPhoto(option.id, kind) : accompanimentPhoto(option.id, kind)} alt="" /><strong>{option.name}</strong><span className="meal-choice-check">{active ? <Check size={16} /> : <Plus size={16} />}</span></button>{active && <span className="meal-choice-included">{supplement === 0 ? "Incluso" : `Supplemento +${euro(supplement)}`}</span>}</article>;
    })}</div>{!visible.length && options.length > 0 && <p>Nessuna bevanda trovata.</p>}
  </section>;
}

function MealSupplement({ name, value, onChange }: { name: string; value: number; onChange: (value: number) => void }) {
  const [text, setText] = useState('');
  const [focused, setFocused] = useState(false);
  const display = focused ? text : Number.isFinite(value) ? (value / 100).toFixed(2) : '';
  return <label className="meal-supplement"><span>Supplemento</span><span>+ <input aria-label={`Supplemento ${name}`} inputMode="decimal" value={display} onFocus={() => { setText(display); setFocused(true); }} onBlur={() => setFocused(false)} onChange={event => { setText(event.target.value); onChange(event.target.value.trim() ? Math.round(Number(event.target.value.replace(',', '.')) * 100) : NaN); }} /> €</span></label>;
}
