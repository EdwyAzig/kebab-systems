'use client';

import { useState } from 'react';
import type { CSSProperties } from 'react';
import { Layers3, Check, ImageIcon } from 'lucide-react';
import type { OptionGroup } from '../lib/catalog';
import type { PreviewIngredient } from '../lib/kebab-preview';
import { accompanimentPhoto, drinkPack, kebabPreviewShot, previewIngredients, previewScale } from '../lib/kebab-preview';

type Props = { shape: 'wrap' | 'sandwich' | 'box'; groups: OptionGroup[]; selections: Record<string, string[]> };

export default function KebabPreview({ shape, groups, selections }: Props) {
  const [opened, setOpened] = useState(false);
  const ingredients = previewIngredients(groups, selections);
  const filling = ingredients.filter((item) => !['side', 'drink'].includes(item.group));
  const side = ingredients.find((item) => item.group === 'side');
  const drink = ingredients.find((item) => item.group === 'drink');
  const scale = previewScale(groups, selections);
  const shot = kebabPreviewShot(filling);
  const drinkSrc = drink ? accompanimentPhoto(drink.visual, 'drink') : null;
  const sideSrc = side ? accompanimentPhoto(side.visual, 'side') : null;
  const label = `Anteprima del tuo ${shape === 'wrap' ? 'kebab in piadina' : shape === 'sandwich' ? 'panino' : 'box'}: ${ingredients.map((item) => item.name).join(', ') || 'senza ripieno selezionato'}`;

  return <div className={`kebab-preview photo-preview-mode ${opened ? 'is-opened' : ''} ${side || drink ? 'has-meal' : ''} ${side ? 'has-side' : ''} ${drink ? 'has-drink' : ''}`}>
    <div className="builder-preview-heading"><span className="builder-live-label">FATTO A MODO TUO</span><p>Lo scegli. <strong>Lo vedi.</strong></p></div>
    <div className="kebab-stage" role="img" aria-label={label}>
      <div className="kebab-photo-board combination-board" style={{ '--meal-scale': scale } as CSSProperties} data-shot={shot}>
        {drinkSrc && <img className={`meal-drink ${drinkPack(drink!.visual)}`} src={drinkSrc} alt="" data-accompaniment={drink!.id} />}
        {sideSrc && <img className="meal-side" src={sideSrc} alt="" data-accompaniment={side.id} />}
        <img className={`meal-combination shape-${shape} ${opened ? 'is-filling' : ''}`} src={shot} alt="" key={shot} />
      </div>
    </div>
    {filling.length > 0 && <button className={`kebab-layer-toggle ${opened ? 'active' : ''}`} aria-pressed={opened} onClick={() => setOpened(!opened)}><Layers3 size={17} />{opened ? 'Ricomponi il kebab' : 'Scopri il ripieno'}</button>}
    <div className="kebab-recipe" aria-label="Ingredienti selezionati">{filling.length ? filling.map((item) => <span key={item.id}><Check size={12} />{item.name}</span>) : <span>Scegli i tuoi ingredienti</span>}</div>
    {(side || drink) && <div className="kebab-meal-chips" aria-label="Il tuo menu">{[side, drink].filter((item): item is PreviewIngredient => Boolean(item)).map((item) => <span key={item.id}>{item.group === 'side' ? `Patatine · ${item.name}` : item.name}</span>)}</div>}
    <small className="kebab-disclaimer"><ImageIcon size={11} /> Foto illustrativa · ingredienti nel riepilogo</small>
  </div>;
}
