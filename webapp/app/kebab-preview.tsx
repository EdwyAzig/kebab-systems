'use client';

import { useState } from 'react';
import type { CSSProperties } from 'react';
import { Layers3 } from 'lucide-react';
import type { OptionGroup } from '../lib/catalog';
import { accompanimentPhoto, drinkPack, kebabPreviewShot, previewIngredients, previewScale } from '../lib/kebab-preview';

type Props = { shape: 'wrap' | 'sandwich' | 'box'; groups: OptionGroup[]; selections: Record<string, string[]>; opened?: boolean };

export function KebabBoard({ shape, groups, selections, opened = false }: Props) {
  const ingredients = previewIngredients(groups, selections);
  const filling = ingredients.filter((item) => !['side', 'drink'].includes(item.group));
  const side = ingredients.find((item) => item.group === 'side');
  const drink = ingredients.find((item) => item.group === 'drink');
  const scale = previewScale(groups, selections);
  const shot = kebabPreviewShot(filling, shape);
  const drinkSrc = drink ? accompanimentPhoto(drink.visual, 'drink') : null;
  const sideSrc = side ? accompanimentPhoto(side.visual, 'side') : null;
  const label = `Anteprima del tuo ${shape === 'wrap' ? 'kebab in piadina' : shape === 'sandwich' ? 'panino' : 'box'}: ${ingredients.map((item) => item.name).join(', ') || 'senza ripieno selezionato'}`;
  return <div className={`kebab-preview photo-preview-mode ${opened ? 'is-opened' : ''} ${side || drink ? 'has-meal' : ''} ${side ? 'has-side' : ''} ${drink ? 'has-drink' : ''}`}>
    <div className="kebab-stage" role="img" aria-label={label}>
      <div className="kebab-photo-board combination-board" style={{ '--meal-scale': scale } as CSSProperties} data-shot={shot}>
        {drink && drinkSrc && <img className={`meal-drink ${drinkPack(drink.visual)}`} src={drinkSrc} alt="" data-accompaniment={drink.id} />}
        {side && sideSrc && <img className="meal-side" src={sideSrc} alt="" data-accompaniment={side.id} />}
        <img className={`meal-combination shape-${shape} ${opened ? 'is-filling' : ''}`} src={shot} alt="" />
      </div>
    </div>
  </div>;
}

export default function KebabPreview({ shape, groups, selections }: Props) {
  const [opened, setOpened] = useState(false);
  const filling = previewIngredients(groups, selections).filter((item) => !['side', 'drink'].includes(item.group));
  return <div className="kebab-preview-frame">
    <KebabBoard shape={shape} groups={groups} selections={selections} opened={opened} />
    {filling.length > 0 && <button className={`kebab-layer-toggle ${opened ? 'active' : ''}`} aria-pressed={opened} onClick={() => setOpened(!opened)}><Layers3 size={17} />{opened ? 'Ricomponi' : 'Apri'}</button>}
  </div>;
}
