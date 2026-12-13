'use client';

import { useId, useRef, useState, useSyncExternalStore } from 'react';
import { ArrowDown, Check, ChevronLeft, ChevronDown, X, Plus, Minus, ShoppingBag, Wheat, CheckCircle2, SlidersHorizontal, CupSoda, CircleSlash2, ImageIcon } from 'lucide-react';
import type { Settings, OptionGroup, Product } from '../lib/catalog';
import { allergenName, euro } from '../lib/catalog';
import { priceLine } from '../lib/domain';
import type { CartLine } from '../lib/domain';
import AnimatedDialog from './ui/animated-dialog';
import FoodIcon from './ui/food-icon';
import { initialSelections, isFixedGroup, groupChoiceHint } from '../lib/option-config';
import { drinkFormatPhotoId, optionThumb, productPhotoSrc } from '../lib/kebab-preview';
import { productPreview } from '../lib/product-preview';
import { drinkShelves, drinkSizeLabel } from '../lib/drink-shelves';
import ProductBoard from './product-preview';

type FlowProduct = Product & { available: boolean; mayContain: string[]; allergensConfirmed: boolean };
type SelectOption = (group: OptionGroup, optionId: string | null) => void;

const phoneQuery = '(max-width: 650px)';
const isPhone = () => window.matchMedia(phoneQuery).matches;

function subscribePhone(notify: () => void) {
  const media = window.matchMedia(phoneQuery);
  media.addEventListener('change', notify);
  return () => media.removeEventListener('change', notify);
}

export default function ProductFlow({ product, settings, initial, onClose, onAdd }: {
  product: FlowProduct; settings: Settings; initial?: CartLine; onClose: () => void; onAdd: (line: CartLine) => void;
}) {
  const phone = useSyncExternalStore(subscribePhone, isPhone, () => false);
  const titleId = useId();
  const phoneScroll = useRef<HTMLDivElement>(null);
  const mealSection = useRef<HTMLElement>(null);
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState('forward');
  const [line, setLine] = useState<CartLine>({ productId: product.id, quantity: initial?.quantity ?? 1, note: initial?.note ?? '', selections: initialSelections(product.optionGroups, initial?.selections) });
  const fixedGroups = product.optionGroups.filter(isFixedGroup);
  const choices = product.optionGroups.filter((group) => !isFixedGroup(group));
  const sizeGroups = choices.filter((group) => group.id === 'size');
  const ingredientGroups = choices.filter((group) => !['size', 'side', 'drink'].includes(group.id));
  const recipeGroups = ingredientGroups.filter((group) => group.id !== 'extras');
  const extraGroups = ingredientGroups.filter((group) => group.id === 'extras');
  const mealGroups = choices.filter((group) => ['side', 'drink'].includes(group.id));
  const choosingBread = sizeGroups.some((group) => group.options.some((option) => option.id === 'wrap' || option.id === 'sandwich'));
  const steps = [
    ...(sizeGroups.length ? [{ id: 'size', label: choosingBread ? 'Pane' : 'Formato', title: choosingBread ? 'Arrotolato o panino.' : 'Scegli la tua misura.', groups: sizeGroups }] : []),
    ...(ingredientGroups.length ? [{ id: 'ingredients', label: 'Ingredienti', title: 'Personalizza la ricetta', groups: ingredientGroups }] : []),
    ...(mealGroups.length ? [{ id: 'meal', label: 'Abbinamenti', title: mealGroups.some((group) => group.id === 'drink' && group.min > 0) ? 'La bevanda del tuo menù' : 'Contorno e bevanda', groups: mealGroups }] : []),
  ];
  if (!steps.length) steps.push({ id: 'simple', label: 'La tua scelta', title: 'Pronto da aggiungere.', groups: [] });
  const current = steps[Math.min(step, steps.length - 1)];
  let priced: ReturnType<typeof priceLine> | undefined; let error = '';
  try { priced = priceLine(settings, line); } catch (e) { error = e instanceof Error ? e.message : 'Controlla le scelte.'; }
  const currentValid = current.groups.every((group) => {
    const selection = line.selections[group.id] ?? [];
    return selection.length >= group.min && selection.length <= group.max;
  });
  function goTo(next: number) { setDirection(next < step ? 'backward' : 'forward'); setStep(next); }
  function toggle(group: OptionGroup, id: string | null) {
    setLine((previous) => {
      const selected = previous.selections[group.id] ?? [];
      const next = id === null ? [] : group.max === 1 ? [id] : selected.includes(id) ? selected.filter((value) => value !== id) : [...selected, id];
      return { ...previous, selections: { ...previous.selections, [group.id]: next } };
    });
  }
  const final = step === steps.length - 1;
  const optionalMealNext = !final && steps.slice(step + 1).every(item => item.id === 'meal' && item.groups.every(group => group.min === 0));
  const canAdd = phone || final || optionalMealNext;
  const preview = productPreview(product, line.selections);
  const photoId = preview.photoId;
  const selectedFormat = sizeGroups[0]?.options.find((option) => line.selections.size?.includes(option.id));
  const selectedCount = Object.values(line.selections).flat().length;

  const isPizza = preview.isPizza;

  const photo = <ProductBoard product={product} selections={line.selections} details />;
  const photoLabel = <span className="flow-photo-label"><ImageIcon size={12} />{photoId.startsWith('upload-') ? 'Foto del locale' : 'Foto illustrativa'}</span>;
  const fixedRecipe = fixedGroups.length > 0 && <div className="fixed-recipe" aria-label="Incluso nella ricetta">{fixedGroups.map((group) => { const option = group.options.find((item) => item.enabled !== false)!; return <span key={group.id}><FoodIcon id={option.icon ?? option.id} size={24} /><strong>{option.name}</strong>{option.priceCents !== 0 && <small>{option.priceCents > 0 ? '+' : ''}{euro(option.priceCents)}</small>}<Check size={14} /></span>; })}</div>;
  const allergens = <details className="flow-allergens"><summary><Wheat size={18} /><span>Ingredienti e allergeni</span><ChevronDown size={17} /></summary><div><p>{product.ingredients}</p><p><strong>Contiene:</strong> {priced?.allergens.length ? priced.allergens.map(allergenName).join(', ') : 'da verificare con il locale'}</p>{product.mayContain.length > 0 && <p><strong>Può contenere:</strong> {product.mayContain.map(allergenName).join(', ')}</p>}<small>{product.allergensConfirmed ? 'Ingredienti e allergeni verificati dal gestore.' : 'Allergeni indicativi, da verificare con il locale.'}</small></div></details>;
  const note = <details className="flow-note"><summary><Plus size={17} />Una nota per la cucina<ChevronDown size={17} /></summary><textarea aria-label="Nota per la cucina" maxLength={160} value={line.note} placeholder="La tua richiesta…" onChange={(event) => setLine({ ...line, note: event.target.value })} /></details>;
  const errorMessage = error && <p className="error-text" role="alert">{error}</p>;

  function showMealOptions() {
    const section = mealSection.current;
    const scroll = phoneScroll.current;
    if (!section || !scroll) return;
    section.focus({ preventScroll: true });
    const padding = Number.parseFloat(getComputedStyle(scroll).scrollPaddingTop) || 0;
    const top = scroll.scrollTop + section.getBoundingClientRect().top - scroll.getBoundingClientRect().top - padding;
    scroll.scrollTo({ top, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }

  const cartActions = <footer className="flow-actions">
    {phone && errorMessage}
    <div className="flow-total"><span>Il tuo totale</span><strong key={priced?.totalCents} className="price-swap">{priced ? euro(priced.totalCents) : '—'}</strong></div>
    <div className="quantity-control"><button aria-label="Riduci quantità" disabled={line.quantity <= 1} onClick={() => setLine({ ...line, quantity: line.quantity - 1 })}><Minus size={16} /></button><span>{line.quantity}</span><button aria-label="Aumenta quantità" disabled={line.quantity >= 20} onClick={() => setLine({ ...line, quantity: line.quantity + 1 })}><Plus size={16} /></button></div>
    <button className="primary flow-next" disabled={!settings.acceptingOrders || (!phone && !currentValid) || (canAdd && !priced)} onClick={() => canAdd ? onAdd(line) : goTo(step + 1)}>{canAdd ? <><ShoppingBag size={19} />{initial ? 'Aggiorna' : 'Aggiungi'}</> : 'Continua'}</button>
    {phone && <span className="sr-only" aria-live="polite">{selectedCount} opzioni selezionate</span>}
  </footer>;

  const renderGroup = (group: OptionGroup, showLegend = true) => <ProductGroup key={group.id} group={group} product={product} selected={line.selections[group.id] ?? []} onSelect={toggle} showLegend={showLegend} />;

  return <AnimatedDialog titleId={titleId} onClose={onClose} className="product-flow product-configurator">
    {(close) => phone ? <div className="flow-mobile">
      <header className="flow-mobile-header">
        <div className="flow-mobile-title">
          <button className="icon-button" type="button" aria-label="Chiudi prodotto" onClick={close}><X size={20} /></button>
          <h1 id={titleId}>{product.name}</h1>
        </div>
        <div className="flow-mobile-photo">
          {photo}
          <div className="flow-mobile-photo-caption">
            {selectedFormat && <span className="flow-mobile-format-name">{selectedFormat.name}</span>}
            {photoLabel}
          </div>
        </div>
      </header>
      <div className="flow-mobile-scroll" ref={phoneScroll}>
        {sizeGroups.length > 0 && <section className="flow-mobile-section flow-mobile-format">
          <h2>{choosingBread ? 'Panino o arrotolato?' : 'Scegli il formato'}</h2>
          {sizeGroups.map((group) => renderGroup(group, sizeGroups.length > 1))}
        </section>}
        {mealGroups.length > 0 && <button className="flow-meal-jump" type="button" onClick={showMealOptions}>
          <span className="flow-meal-symbol"><CupSoda size={20} /></span>
          <span><strong>Completa il tuo menù</strong><small>{mealGroups.length > 1 ? 'Contorno e bevanda' : mealGroups[0].id === 'side' ? 'Scegli il contorno' : 'Scegli la bevanda'}</small></span>
          <ArrowDown size={17} />
        </button>}
        {(fixedRecipe || recipeGroups.length > 0) && <section className="flow-mobile-section flow-mobile-recipe">
          <h2>{recipeGroups.length > 0 ? 'Personalizza la ricetta' : 'Incluso nella ricetta'}</h2>
          {fixedRecipe}
          {recipeGroups.map((group) => renderGroup(group))}
        </section>}
        {extraGroups.map((group) => <section key={group.id} className="flow-mobile-section flow-mobile-recipe flow-mobile-extras">
          <div className="flow-mobile-extras-heading"><h2>{group.name}</h2><small>{groupChoiceHint(group)}</small></div>
          {renderGroup(group, false)}
        </section>)}
        {mealGroups.length > 0 && <section className="flow-mobile-section flow-mobile-meal" tabIndex={-1} ref={mealSection} aria-labelledby={`${titleId}-meal`}>
          <h2 id={`${titleId}-meal`}>Completa il tuo menù</h2>
          {mealGroups.length > 1 && mealGroups.every((group) => group.min === 0) && <p>Scegli un contorno, una bevanda o entrambi.</p>}
          {mealGroups.map((group) => {
            const selected = group.options.filter((option) => line.selections[group.id]?.includes(option.id));
            return <details key={group.id} className="flow-meal-choice">
              <summary>
                <span className="flow-meal-symbol"><FoodIcon id={group.id === 'side' ? 'fries' : 'cola'} size={25} /></span>
                <span><strong>{group.id === 'side' ? 'Contorno' : 'Bevanda'}</strong><small>{selected.map((option) => option.name).join(', ') || (group.min === 0 ? 'Facoltativo' : 'Da scegliere')}</small></span>
                <ChevronDown size={18} />
              </summary>
              {renderGroup(group, false)}
            </details>;
          })}
        </section>}
        <div className="flow-mobile-info">{note}{allergens}</div>
      </div>
      {cartActions}
    </div> : <div className="flow-shell">

      <aside className={`flow-visual${isPizza ? ' is-pizza' : ''}`}>
        {photo}
        <button className="flow-close icon-button" aria-label="Chiudi prodotto" onClick={close}><X size={20} /></button>
        {photoLabel}
        <div className="flow-product-name"><span className="flow-product-category">{isPizza ? 'APPENA SFORNATA' : 'LA TUA SCELTA'}</span><h1 id={titleId}>{product.name}</h1><div className="flow-image-price"><span>Da personalizzare</span><strong>{euro(product.priceCents)}</strong></div></div>
      </aside>
      <div className="flow-panel">
        <nav className="flow-progress" aria-label="Passaggi ordine">
          {steps.map((item, index) => <button key={item.id} className={index === step ? 'active' : index < step ? 'done' : ''} aria-current={index === step ? 'step' : undefined} disabled={index > step} onClick={() => goTo(index)}>
            <span className="step-symbol">{index < step ? <Check size={16} /> : item.id === 'meal' ? <CupSoda size={19} /> : item.id === 'ingredients' ? <SlidersHorizontal size={19} /> : <FoodIcon id={product.categoryId} size={24} />}</span><span>{item.label}</span>
          </button>)}
        </nav>
        <div className="flow-scroll" key={current.id} data-direction={direction}>
          <header className="flow-step-heading"><div><span className="flow-step-caption">{step + 1} di {steps.length}</span><h2>{current.title}</h2></div>{step > 0 && <button className="icon-button back-step" aria-label="Passaggio precedente" onClick={() => goTo(step - 1)}><ChevronLeft size={19} /></button>}</header>
          {step === 0 && fixedRecipe}
          {current.groups.map((group) => renderGroup(group))}
          {!current.groups.length && <div className="simple-product"><span><CheckCircle2 size={28} /></span><div><strong>{product.name}</strong><p>Scegli la quantità qui sotto.</p></div></div>}
          {allergens}
          {canAdd && note}
          {canAdd && errorMessage}
        </div>
        {optionalMealNext && <button className="secondary flow-optional-meal" onClick={() => goTo(step + 1)}>Aggiungi contorno o bevanda <CupSoda size={17} /></button>}
        {cartActions}
        <span className="sr-only" aria-live="polite">{selectedCount} opzioni selezionate</span>
      </div>
    </div>}
  </AnimatedDialog>;
}

function ProductGroup({ group, product, selected, onSelect, showLegend }: {
  group: OptionGroup; product: FlowProduct; selected: string[]; onSelect: SelectOption; showLegend: boolean;
}) {
  return <fieldset className={`visual-group group-${group.id}`}>
    <legend className={showLegend ? undefined : 'sr-only'}>{group.name}<small>{groupChoiceHint(group)}</small></legend>
    {group.id === 'drink' && group.max === 1 ? <DrinkPicker group={group} selected={selected} onSelect={(id) => onSelect(group, id)} /> : <div className={`visual-options ${group.id === 'size' ? 'size-options' : ''}`}>
      {group.min === 0 && group.max === 1 && <label className={`visual-option ${selected.length === 0 ? 'chosen' : ''}`}>
        <input type="radio" name={group.id} checked={selected.length === 0} onChange={() => onSelect(group, null)} /><span className="option-art"><CircleSlash2 size={34} strokeWidth={1.4} /></span><strong>No grazie</strong><span className="option-check"><Check size={12} /></span>
      </label>}
      {group.options.filter((option) => option.enabled !== false).map((option) => {
        const checked = selected.includes(option.id);
        const isSize = group.id === 'size';
        const drinkFormat = isSize && product.categoryId === 'drinks' ? productPhotoSrc(drinkFormatPhotoId(product.photoId, option.id)) : null;
        const thumb = drinkFormat ?? optionThumb(group.id, ['side', 'drink'].includes(group.id) ? option.id : (option.icon ?? option.id));
        return <label className={`visual-option ${checked ? 'chosen' : ''} ${thumb ? 'has-thumb' : ''}`} key={option.id}>
          <input type={group.max === 1 ? 'radio' : 'checkbox'} name={group.id} checked={checked} onChange={() => onSelect(group, option.id)} disabled={!checked && group.max !== 1 && selected.length >= group.max} />
          <span className={`option-art ${isSize ? `portion-${option.id}` : ''} ${thumb ? 'option-thumb' : ''}`}>{thumb ? <img src={thumb} alt="" /> : <FoodIcon id={option.icon ?? option.id} category={product.categoryId} size={isSize ? 62 : 43} />}</span>
          <strong>{option.name}</strong>{option.priceCents !== 0 ? <small>{option.priceCents > 0 ? '+' : ''}{euro(option.priceCents)}</small> : isSize ? <small>Prezzo base</small> : null}
          <span className="option-check"><Check size={12} /></span>
        </label>;
      })}
    </div>}
  </fieldset>;
}

function DrinkPicker({ group, selected, onSelect }: { group: OptionGroup; selected: string[]; onSelect: (id: string | null) => void }) {
  const shelves = drinkShelves(group.options);
  const chosenId = selected[0];
  return <div className="drink-shelves">
    {group.min === 0 && <label className={`visual-option drink-skip ${selected.length === 0 ? 'chosen' : ''}`}>
      <input type="radio" name={group.id} checked={selected.length === 0} onChange={() => onSelect(null)} /><span className="option-art"><CircleSlash2 size={28} strokeWidth={1.4} /></span><strong>No grazie</strong><span className="option-check"><Check size={12} /></span>
    </label>}
    {shelves.map((shelf) => {
      const active = shelf.items.find((item) => item.sizes.some((size) => size.id === chosenId));
      return <section className="drink-shelf" key={shelf.id} aria-label={shelf.name}>
        <h3 className="drink-shelf-title">{shelf.name}</h3>
        <div className="visual-options">
          {shelf.items.map((item) => {
            const current = item.sizes.find((size) => size.id === chosenId) ?? item.sizes[0];
            const checked = item.sizes.some((size) => size.id === chosenId);
            const thumb = optionThumb('drink', current.id);
            return <label className={`visual-option ${checked ? 'chosen' : ''} ${thumb ? 'has-thumb' : ''}`} key={item.id}>
              <input type="radio" name={group.id} checked={checked} onChange={() => { if (!checked) onSelect(item.sizes[0].id); }} />
              <span className={`option-art ${thumb ? 'option-thumb' : ''}`}>{thumb ? <img src={thumb} alt="" /> : <FoodIcon id={current.icon ?? item.id} category="drinks" size={43} />}</span>
              <strong>{item.name}</strong>{current.priceCents !== 0 ? <small>{current.priceCents > 0 ? '+' : ''}{euro(current.priceCents)}</small> : null}
              <span className="option-check"><Check size={12} /></span>
            </label>;
          })}
        </div>
        {active && active.sizes.length > 1 && <div className="drink-sizes" role="group" aria-label={`Formato ${active.name}`}>
          {active.sizes.map((size, index) => {
            const delta = size.priceCents - active.sizes[0].priceCents;
            const label = index === 0 ? drinkSizeLabel(size) : `Più grande · ${drinkSizeLabel(size)}`;
            const thumb = optionThumb('drink', size.id);
            return <button type="button" key={size.id} className={size.id === chosenId ? 'chosen' : ''} aria-pressed={size.id === chosenId} onClick={() => onSelect(size.id)}>
              {thumb ? <img src={thumb} alt="" /> : null}
              <span>{label}{delta > 0 ? <small>+{euro(delta)}</small> : null}</span>
            </button>;
          })}
        </div>}
      </section>;
    })}
  </div>;
}
