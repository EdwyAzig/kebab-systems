'use client';
import type { CSSProperties } from 'react';
import { ImageIcon, Plus } from 'lucide-react';
import { categories, euro } from '../lib/catalog';
import type { Product } from '../lib/catalog';
import { photo, photoPosition } from '../lib/photos';
export default function MenuSections({ items, grouped, onSelect }: { items: Product[]; grouped: boolean; onSelect: (id: string) => void }) {
  const sections = grouped ? categories.map((category) => ({ id: category.id, name: category.name, items: items.filter((p) => p.categoryId === category.id) })).filter((section) => section.items.length) : [{ id: 'results', name: '', items }];
  return <div className="menu-sections">{sections.map((section) => <section key={section.id} className="catalog-section" aria-label={section.name || 'Prodotti'}>{section.name && <header><h3>{section.name}</h3><span>{section.items.length}</span></header>}<div className="product-grid">{section.items.map((product, index) => { const image = photo(product.photoId); return <button key={product.id} className="product-card" style={{ "--card-index": index % 9 } as CSSProperties} aria-label={`${product.name}, ${euro(product.priceCents)}`} onClick={() => onSelect(product.id)}><div className="product-image">{image ? <img className="food-photo" src={image} alt={product.name} style={{ objectPosition: photoPosition(product.photoId) }} loading="lazy" /> : <div className="photo-placeholder"><ImageIcon size={34} strokeWidth={1.3} /></div>}{!product.photoId.startsWith('upload-') && image && <span className="image-caption">Foto illustrativa</span>}</div><div className="product-body"><h4>{product.name}</h4><div className="product-bottom"><strong>{euro(product.priceCents)}</strong><span className="add-circle"><Plus size={20} /></span></div></div></button>; })}</div></section>)}</div>;
}
