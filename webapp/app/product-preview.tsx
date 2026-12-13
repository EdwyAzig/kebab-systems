'use client';

import type { CSSProperties } from 'react';
import type { Product } from '../lib/catalog';
import { photoPosition } from '../lib/photos';
import { useWorkspacePhoto } from './workspace-client';
import { accompanimentPhoto, drinkPack, kebabPreviewShot, previewIngredients } from '../lib/kebab-preview';
import { productPreview } from '../lib/product-preview';
import { menuPhotoSelections } from '../lib/meal-builder';
import FoodIcon from './ui/food-icon';

export default function ProductBoard({ product, selections: selected, details = false, catalogPhoto = false, priority = false }: {
  product: Product; selections: Record<string, string[]>; details?: boolean; catalogPhoto?: boolean; priority?: boolean;
}) {
  const photo = useWorkspacePhoto();
  const selections = catalogPhoto ? menuPhotoSelections(product, selected) : selected;
  const preview = productPreview(product, selections);
  const src = preview.shape ? kebabPreviewShot(previewIngredients(product.optionGroups, selections), preview.shape) : photo(preview.photoId);
  const accompaniments = [...preview.sides, ...preview.drinks];
  const label = [product.name, ...accompaniments.map((item) => item.name), ...preview.extras.map((item) => item.name)].join(', ');
  const drinkClass = product.categoryId === 'drinks' ? drinkPack(preview.photoId) : '';
  return <div className={`product-composition ${preview.shape ? `shape-${preview.shape}` : ''} ${preview.isPizza ? 'pizza-composition' : ''} ${accompaniments.length ? 'with-accompaniments' : ''} ${preview.sides.length ? 'has-side' : ''} ${details ? 'with-details' : ''} ${drinkClass}`} role="img" aria-label={`Anteprima: ${label}`}>
    <div className="composition-scene">
      <div className="composition-layout">
      <div className="composition-main" style={{ '--product-scale': preview.scale } as CSSProperties}>
        {src ? <img key={src} src={src} alt="" loading={details || priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : undefined} decoding="async" style={{ objectPosition: preview.shape ? 'center' : photoPosition(preview.photoId) }} /> : <FoodIcon id={product.categoryId} size={100} />}
      </div>
      {accompaniments.length > 0 && <div className="composition-accompaniments">{accompaniments.map((item) => <div key={item.id} className={`composition-item composition-${item.group} ${item.group === 'drink' ? drinkPack(item.visual) : ''} ${item.visual.includes('juice') ? 'is-juice' : ''}`} data-accompaniment={item.id} style={{ '--accompaniment-index': Math.min(2, accompaniments.filter((entry) => entry.group === item.group).indexOf(item)) } as CSSProperties}>
        <img key={accompanimentPhoto(item.visual, item.group as 'side' | 'drink')} src={item.photoId ? photo(item.photoId) ?? accompanimentPhoto(item.visual, item.group as 'side' | 'drink') : accompanimentPhoto(item.visual, item.group as 'side' | 'drink')} alt="" loading={details ? 'eager' : 'lazy'} decoding="async" />
      </div>)}</div>}
      </div>
    </div>
  </div>;
}
