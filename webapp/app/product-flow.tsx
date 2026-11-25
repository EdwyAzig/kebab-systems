'use client';

import { useState } from 'react';
import { Check, ChevronLeft, ChevronDown, X, Plus, Minus, ShoppingBag, Wheat, CheckCircle2, SlidersHorizontal, CupSoda, CircleSlash2, ImageIcon } from 'lucide-react';
import type { Settings, OptionGroup, Product } from '../lib/catalog';
import { allergenName, euro } from '../lib/catalog';
import { priceLine } from '../lib/domain';
import type { CartLine } from '../lib/domain';
import { photo } from '../lib/photos';
import AnimatedDialog from './ui/animated-dialog';
import FoodIcon from './ui/food-icon';
import { initialSelections, isFixedGroup, groupChoiceHint } from '../lib/option-config';
import { kebabShape, optionThumb } from '../lib/kebab-preview';
import KebabPreview from './kebab-preview';

type FlowProduct = Product & { available: boolean; mayContain: string[]; allergensConfirmed: boolean };

export default function ProductFlow({ product, settings, initial, onClose, onAdd }: {
  product: FlowProduct; settings: Settings; initial?: CartLine; onClose: () => void; onAdd: (line: CartLine) => void;
}) {
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState('forward');
  const [line, setLine] = useState<CartLine>({ productId: product.id, quantity: initial?.quantity ?? 1, note: initial?.note ?? '', selections: initialSelections(product.optionGroups, initial?.selections) });
  const fixedGroups = product.optionGroups.filter(isFixedGroup);
  const choices = product.optionGroups.filter((group) => !isFixedGroup(group));
  const sizeGroups = choices.filter((group) => group.id === 'size');
  const ingredientGroups = choices.filter((group) => !['size', 'side', 'drink'].includes(group.id));
  const mealGroups = choices.filter((group) => ['side', 'drink'].includes(group.id));
  const steps = [
    ...(sizeGroups.length ? [{ id: 'size', label: 'Formato', title: 'Scegli la tua misura.', groups: sizeGroups }] : []),
    ...(ingredientGroups.length ? [{ id: 'ingredients', label: 'Ingredienti', title: 'Come piace a te.', groups: ingredientGroups }] : []),
    ...(mealGroups.length ? [{ id: 'meal', label: 'Il menu', title: 'Ci mettiamo qualcosa?', groups: mealGroups }] : []),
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
    const selected = line.selections[group.id] ?? [];
    const next = id === null ? [] : group.max === 1 ? [id] : selected.includes(id) ? selected.filter((value) => value !== id) : [...selected, id];
    setLine({ ...line, selections: { ...line.selections, [group.id]: next } });
  }
  const final = step === steps.length - 1;
  const src = photo(product.photoId);
  const selectedCount = Object.values(line.selections).flat().length;
  const shape = kebabShape(product);

  return <AnimatedDialog titleId="product-flow-name" onClose={onClose} className={`product-flow ${shape ? 'kebab-builder' : ''}`}>
    {(close) => <div className="flow-shell">
      <aside className="flow-visual">
        {shape ? <KebabPreview shape={shape} groups={product.optionGroups} selections={line.selections} /> : src ? <img src={src} alt={product.name} /> : <div className="flow-image-placeholder"><FoodIcon id={product.categoryId} size={100} /></div>}
        <button className="flow-close icon-button" aria-label="Chiudi prodotto" onClick={close}><X size={20} /></button>
        {!shape && <span className="flow-photo-label"><ImageIcon size={12} />{product.photoId.startsWith('upload-') ? 'Foto del locale' : 'Foto illustrativa'}</span>}
        <div className="flow-product-name"><span className="flow-product-category">{product.categoryId === 'pizza' ? 'APPENA SFORNATA' : 'LA TUA SCELTA'}</span><h1 id="product-flow-name">{product.name}</h1><div className="flow-image-price"><span>Da personalizzare</span><strong>{euro(product.priceCents)}</strong></div></div>
      </aside>
      <div className="flow-panel">
        <nav className="flow-progress" aria-label="Passaggi ordine">
          {steps.map((item, index) => <button key={item.id} className={index === step ? 'active' : index < step ? 'done' : ''} aria-current={index === step ? 'step' : undefined} disabled={index > step} onClick={() => goTo(index)}>
            <span className="step-symbol">{index < step ? <Check size={16} /> : item.id === 'meal' ? <CupSoda size={19} /> : item.id === 'ingredients' ? <SlidersHorizontal size={19} /> : <FoodIcon id={product.categoryId} size={24} />}</span><span>{item.label}</span>
          </button>)}
        </nav>
        <div className="flow-scroll" key={current.id} data-direction={direction}>
          <header className="flow-step-heading"><div><span className="flow-step-caption">{step + 1} di {steps.length}{shape ? ' · Kebab builder' : ''}</span><h2>{current.title}</h2>{shape && <><p className="builder-product-caption">{product.name}</p><p className="builder-step-hint">Scegli qui. Guardalo prendere forma accanto.</p></>}</div>{step > 0 && <button className="icon-button back-step" aria-label="Passaggio precedente" onClick={() => goTo(step - 1)}><ChevronLeft size={19} /></button>}</header>
          {step === 0 && fixedGroups.length > 0 && <div className="fixed-recipe" aria-label="Incluso nella ricetta">{fixedGroups.map((group) => { const option = group.options.find((item) => item.enabled !== false)!; return <span key={group.id}><FoodIcon id={option.icon ?? option.id} size={24} /><strong>{option.name}</strong>{option.priceCents !== 0 && <small>{option.priceCents > 0 ? '+' : ''}{euro(option.priceCents)}</small>}<Check size={14} /></span>; })}</div>}
          {current.groups.map((group) => <fieldset className={`visual-group group-${group.id}`} key={group.id}>
            <legend>{group.name}<small>{groupChoiceHint(group)}</small></legend>
            <div className={`visual-options ${group.id === 'size' ? 'size-options' : ''}`}>
              {group.min === 0 && group.max === 1 && <label className={`visual-option ${(line.selections[group.id] ?? []).length === 0 ? 'chosen' : ''}`}>
                <input type="radio" name={group.id} checked={(line.selections[group.id] ?? []).length === 0} onChange={() => toggle(group, null)} /><span className="option-art"><CircleSlash2 size={34} strokeWidth={1.4} /></span><strong>No grazie</strong><span className="option-check"><Check size={12} /></span>
              </label>}
              {group.options.filter((option) => option.enabled !== false).map((option, index) => {
                const checked = (line.selections[group.id] ?? []).includes(option.id);
                const isSize = group.id === 'size';
                const thumb = optionThumb(group.id, ['side', 'drink'].includes(group.id) ? option.id : (option.icon ?? option.id));
                return <label className={`visual-option ${checked ? 'chosen' : ''} ${thumb ? 'has-thumb' : ''}`} key={option.id} style={{ '--item-index': index } as React.CSSProperties}>
                  <input type={group.max === 1 ? 'radio' : 'checkbox'} name={group.id} checked={checked} onChange={() => toggle(group, option.id)} disabled={!checked && group.max !== 1 && (line.selections[group.id]?.length ?? 0) >= group.max} />
                  <span className={`option-art ${isSize ? `portion-${option.id}` : ''} ${thumb ? 'option-thumb' : ''}`}>{thumb ? <img src={thumb} alt="" /> : <FoodIcon id={option.icon ?? option.id} category={product.categoryId} size={isSize ? 62 : 43} />}</span>
                  <strong>{option.name}</strong>{option.priceCents !== 0 ? <small>{option.priceCents > 0 ? '+' : ''}{euro(option.priceCents)}</small> : isSize ? <small>Prezzo base</small> : null}
                  <span className="option-check"><Check size={12} /></span>
                </label>;
              })}
            </div>
          </fieldset>)}
          {!current.groups.length && <div className="simple-product"><span><CheckCircle2 size={28} /></span><div><strong>{product.name}</strong><p>Scegli la quantità qui sotto.</p></div></div>}
          <details className="flow-allergens"><summary><Wheat size={18} /><span>Ingredienti e allergeni</span><ChevronDown size={17} /></summary><div><p>{product.ingredients}</p><p><strong>Contiene:</strong> {priced?.allergens.length ? priced.allergens.map(allergenName).join(', ') : 'da verificare con il locale'}</p>{product.mayContain.length > 0 && <p><strong>Può contenere:</strong> {product.mayContain.map(allergenName).join(', ')}</p>}<small>{product.allergensConfirmed ? 'Scheda demo confermata dal gestore.' : 'Scheda demo da confermare con il locale.'}</small></div></details>
          {final && <details className="flow-note"><summary><Plus size={17} />Una nota per la cucina<ChevronDown size={17} /></summary><textarea aria-label="Nota per la cucina" maxLength={160} value={line.note} placeholder="La tua richiesta…" onChange={(event) => setLine({ ...line, note: event.target.value })} /></details>}
          {final && !priced && <p className="error-text" role="alert">{error}</p>}
        </div>
        <footer className="flow-actions"><div className="flow-total"><span>Il tuo totale</span><strong key={priced?.totalCents} className="price-swap">{priced ? euro(priced.totalCents) : '—'}</strong></div><div className="quantity-control"><button aria-label="Riduci quantità" disabled={line.quantity <= 1} onClick={() => setLine({ ...line, quantity: line.quantity - 1 })}><Minus size={16} /></button><span>{line.quantity}</span><button aria-label="Aumenta quantità" disabled={line.quantity >= 20} onClick={() => setLine({ ...line, quantity: line.quantity + 1 })}><Plus size={16} /></button></div><button className="primary flow-next" disabled={!settings.acceptingOrders || !currentValid || (final && !priced)} onClick={() => final ? onAdd(line) : goTo(step + 1)}>{final ? <><ShoppingBag size={19} />{initial ? 'Aggiorna' : 'Aggiungi'}</> : 'Continua'}</button></footer>
        <span className="sr-only" aria-live="polite">{selectedCount} opzioni selezionate</span>
      </div>
    </div>}
  </AnimatedDialog>;
}
