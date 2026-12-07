'use client';

import { Info, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { configuredProduct, euro } from '../lib/catalog';
import type { Settings } from '../lib/catalog';
import { priceLine } from '../lib/domain';
import type { CartLine } from '../lib/domain';
import ProductBoard from './product-preview';

function FoodPhotoFallback({ name }: { name: string }) {
  return (
    <div className="photo-placeholder">
      <ShoppingBag size={28} strokeWidth={1.2} />
      <span>{name}</span>
    </div>
  );
}

export default function CartContents({
  cart,
  settings,
  onEdit,
  onChange,
  compact = false,
  title = 'Il tuo ordine',
  showDemoNote = !compact,
}: {
  cart: CartLine[];
  settings: Settings;
  onEdit: (id: string, index: number) => void;
  onChange: (cart: CartLine[]) => void;
  compact?: boolean;
  title?: string;
  showDemoNote?: boolean;
}) {
  const count = cart.reduce((sum, line) => sum + line.quantity, 0);
  return (
    <>
      {title.trim() ? (
        <div className="cart-title">
          <h3>{title}</h3>
          <span>
            <ShoppingBag size={19} />
            {count}
          </span>
        </div>
      ) : null}
      {cart.length === 0 ? (
        <div className="cart-empty">
          <span>
            <ShoppingBag size={39} strokeWidth={1.35} />
          </span>
          <strong>Da dove cominciamo?</strong>
          <p>Scegli qualcosa dal menu.</p>
        </div>
      ) : (
        <div className="cart-lines">
          {cart.map((line, index) => {
            const product = configuredProduct(settings, line.productId);
            let priced;
            try {
              priced = priceLine(settings, line);
            } catch {
              /* Keep unavailable items removable. */
            }
            return (
              <article className="cart-line" key={index}>
                <div className="cart-line-image">
                  {product ? (
                    <ProductBoard product={product} selections={line.selections} />
                  ) : (
                    <FoodPhotoFallback name="Prodotto" />
                  )}
                </div>
                <div className="cart-line-content">
                  <div className="cart-line-top">
                    <strong>{product?.name ?? 'Prodotto'}</strong>
                    <span className="cart-line-price">{priced ? euro(priced.totalCents) : '—'}</span>
                  </div>
                  {priced ? (
                    <details className="cart-line-options">
                      <summary>
                        <span className="cart-line-summary-text">
                          {priced.choices.slice(0, 2).join(' · ') || 'Ricetta base'}
                        </span>
                        {priced.choices.length > 2 && (
                          <span className="cart-line-more">Vedi tutte ({priced.choices.length})</span>
                        )}
                      </summary>
                      <p>{priced.choices.join(' · ')}</p>
                      {line.note && <p>{line.note}</p>}
                    </details>
                  ) : (
                    <p className="error-text">Non più disponibile</p>
                  )}
                  {priced?.omitted.length ? <span className="omitted">{priced.omitted.join(' · ').toLocaleUpperCase('it-IT')}</span> : null}
                  <div className="cart-line-actions">
                    <div className="quantity-control small">
                      <button
                        type="button"
                        aria-label={`Riduci quantità ${product?.name}`}
                        onClick={() =>
                          onChange(
                            line.quantity === 1
                              ? cart.filter((_, i) => i !== index)
                              : cart.map((item, i) => (i === index ? { ...item, quantity: item.quantity - 1 } : item)),
                          )
                        }
                      >
                        <Minus size={13} />
                      </button>
                      <span>{line.quantity}</span>
                      <button
                        type="button"
                        aria-label={`Aumenta quantità ${product?.name}`}
                        disabled={line.quantity >= 20}
                        onClick={() =>
                          onChange(cart.map((item, i) => (i === index ? { ...item, quantity: item.quantity + 1 } : item)))
                        }
                      >
                        <Plus size={13} />
                      </button>
                    </div>
                    <div className="cart-line-tools">
                      <button type="button" className="text-button" onClick={() => onEdit(line.productId, index)}>
                        Modifica
                      </button>
                      <button
                        type="button"
                        onClick={() => onChange(cart.filter((_, i) => i !== index))}
                        className="remove-line"
                        aria-label={`Rimuovi ${product?.name}`}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
      {showDemoNote && cart.length > 0 && (
        <div className="checkout-demo-note">
          <Info size={14} />
          Ordine di prova · nessun addebito
        </div>
      )}
    </>
  );
}
