'use client';

import type { CSSProperties } from 'react';
import type { Product } from '../lib/catalog';
import { photo, photoPosition } from '../lib/photos';
import { accompanimentPhoto, drinkPack } from '../lib/kebab-preview';
import { productPreview } from '../lib/product-preview';
import { KebabBoard } from './kebab-preview';
import FoodIcon from './ui/food-icon';

export default function ProductBoard({ product, selections, details = false }: {
  product: Product; selections: Record<string, string[]>; details?: boolean;
}) {
  const preview = productPreview(product, selections);
  if (preview.shape) return <KebabBoard shape={preview.shape} groups={product.optionGroups} selections={selections} />;
  const src = photo(preview.photoId);
  const accompaniments = [...preview.sides, ...preview.drinks];
  const label = [product.name, ...accompaniments.map((item) => item.name), ...preview.extras.map((item) => item.name)].join(', ');
  const drinkClass = product.categoryId === 'drinks' ? drinkPack(preview.photoId) : '';
  return <div className={`product-composition ${preview.isPizza ? 'pizza-composition' : ''} ${accompaniments.length ? 'with-accompaniments' : ''} ${details ? 'with-details' : ''} ${drinkClass}`} role="img" aria-label={`Anteprima: ${label}`}>
    <div className="composition-scene">
      <div className="composition-main" style={{ '--product-scale': preview.scale } as CSSProperties}>
        {src ? <img key={src} src={src} alt="" loading={details ? 'eager' : 'lazy'} style={{ objectPosition: photoPosition(preview.photoId) }} /> : <FoodIcon id={product.categoryId} size={100} />}
      </div>
      {accompaniments.length > 0 && <div className="composition-accompaniments">{accompaniments.map((item) => <div key={item.id} className={`composition-item composition-${item.group} ${item.group === 'drink' ? drinkPack(item.visual) : ''}`} data-accompaniment={item.id} style={{ '--accompaniment-index': accompaniments.filter((entry) => entry.group === item.group).indexOf(item) } as CSSProperties}>
        <img key={accompanimentPhoto(item.visual, item.group as 'side' | 'drink')} src={accompanimentPhoto(item.visual, item.group as 'side' | 'drink')} alt="" />
      </div>)}</div>}
    </div>
    {details && preview.extras.length > 0 && <div className="composition-extras" aria-hidden="true">{preview.extras.map((item) => <span key={item.id}><FoodIcon id={item.visual} size={24} />{item.name}</span>)}</div>}
  </div>;
}
