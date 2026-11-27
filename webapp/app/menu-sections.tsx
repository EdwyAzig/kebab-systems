'use client';
import type { CSSProperties } from 'react';
import { Plus } from 'lucide-react';
import { categories, euro } from '../lib/catalog';
import type { Product } from '../lib/catalog';
import { productPreview } from '../lib/product-preview';
import { initialSelections } from '../lib/option-config';
import ProductBoard from './product-preview';
export default function MenuSections({ items, grouped, onSelect }: { items: Product[]; grouped: boolean; onSelect: (id: string) => void }) {
  const sections = grouped ? categories.map((category) => ({ id: category.id, name: category.name, items: items.filter((p) => p.categoryId === category.id) })).filter((section) => section.items.length) : [{ id: 'results', name: '', items }];
  return <div className="menu-sections">{sections.map((section) => <section key={section.id} id={grouped && section.name ? `section-${section.id}` : undefined} className={`catalog-section${section.id === 'pizza' ? ' is-pizza-section' : ''}`} aria-label={section.name || 'Prodotti'}>{section.name && <header><h3>{section.name}</h3><span>{section.items.length}</span></header>}<div className="product-grid">{section.items.map((product, index) => {
    const selections = initialSelections(product.optionGroups);
    const preview = productPreview(product, selections);
    return <button key={product.id} className={`product-card${preview.isPizza ? ' is-pizza' : ''}`} style={{ "--card-index": index % 9 } as CSSProperties} aria-label={`${product.name}, ${euro(product.priceCents)}`} onClick={() => onSelect(product.id)}>
      <div className="product-image composition-preview">
        <ProductBoard product={product} selections={selections} />
      </div>
      <div className="product-body"><h4>{product.name}</h4>{product.categoryId === 'pizza' && product.ingredients ? <p className="product-blurb">{product.ingredients}</p> : null}<div className="product-bottom"><strong>{euro(product.priceCents)}</strong><span className="add-circle"><Plus size={20} /></span></div></div>
    </button>;
  })}</div></section>)}</div>;
}
