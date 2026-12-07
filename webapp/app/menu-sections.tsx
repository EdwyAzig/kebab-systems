'use client';
import type { CSSProperties } from 'react';
import { Plus } from 'lucide-react';
import { euro } from '../lib/catalog';
import type { Product } from '../lib/catalog';
import { productPreview } from '../lib/product-preview';
import { initialSelections } from '../lib/option-config';
import ProductBoard from './product-preview';

export default function MenuProductGrid({ items, onSelect }: { items: Product[]; onSelect: (id: string) => void }) {
  return <div className="product-grid">{items.map((product, index) => {
    const selections = initialSelections(product.optionGroups);
    const preview = productPreview(product, selections);
    return <button key={product.id} className={`product-card${preview.isPizza ? ' is-pizza' : ''}`} style={{ '--card-index': index % 9 } as CSSProperties} aria-label={`${product.name}, ${euro(product.priceCents)}`} onClick={() => onSelect(product.id)}>
      <div className="product-image composition-preview"><ProductBoard product={product} selections={selections} catalogPhoto /></div>
      <div className="product-body"><h4>{product.name}</h4>{product.ingredients || product.description ? <p className="product-blurb">{product.ingredients || product.description}</p> : null}<div className="product-bottom"><span className="product-customize">{product.optionGroups.some(group => group.enabled !== false && group.options.filter(option => option.enabled !== false).length > group.min) ? 'Personalizza' : 'Scegli'} · {euro(product.priceCents)}</span></div></div>
    </button>;
  })}</div>;
}
