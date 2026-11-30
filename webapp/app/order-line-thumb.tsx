'use client';

import { configuredProduct } from '../lib/catalog';
import type { Settings } from '../lib/catalog';
import type { OrderLine } from '../lib/domain';
import ProductBoard from './product-preview';
import { Utensils } from 'lucide-react';

export default function OrderLineThumb({ line, settings }: { line: OrderLine; settings: Settings }) {
  const product = configuredProduct(settings, line.productId);
  if (!product) {
    return <div className="order-line-thumb placeholder" aria-hidden="true"><Utensils size={22} strokeWidth={1.4} /></div>;
  }
  return (
    <div className="order-line-thumb" aria-hidden="true">
      <ProductBoard product={product} selections={line.selections} />
    </div>
  );
}
