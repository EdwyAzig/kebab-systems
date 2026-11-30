import type { Settings } from './catalog.ts';
import { priceLine, type CartLine, type Order, type OrderLine } from './domain.ts';

export type ReorderChange = {
  kind: 'unavailable' | 'price' | 'option' | 'name';
  productId: string;
  message: string;
};

export type ReorderPlan = {
  lines: CartLine[];
  skipped: CartLine[];
  changes: ReorderChange[];
  previousTotalCents: number;
  nextTotalCents: number;
  /** nextTotalCents - previousTotalCents */
  deltaCents: number;
};

function asCartLine(line: OrderLine): CartLine {
  return {
    productId: line.productId,
    quantity: line.quantity,
    selections: structuredClone(line.selections),
    note: line.note,
  };
}

/** Rebuild cart lines from a past order, validating against the current catalog. */
export function planReorder(settings: Settings, order: Order): ReorderPlan {
  const lines: CartLine[] = [];
  const skipped: CartLine[] = [];
  const changes: ReorderChange[] = [];
  let nextTotalCents = 0;

  for (const line of order.lines) {
    const cartLine = asCartLine(line);
    try {
      const priced = priceLine(settings, cartLine);
      lines.push(cartLine);
      nextTotalCents += priced.totalCents;
      if (priced.name !== line.name) {
        changes.push({ kind: 'name', productId: line.productId, message: `«${line.name}» ora si chiama «${priced.name}».` });
      }
      if (priced.unitPriceCents !== line.unitPriceCents) {
        const before = (line.unitPriceCents / 100).toFixed(2).replace('.', ',');
        const after = (priced.unitPriceCents / 100).toFixed(2).replace('.', ',');
        changes.push({ kind: 'price', productId: line.productId, message: `Il prezzo di ${priced.name} è passato da ${before} € a ${after} €.` });
      }
      const choiceChanged = priced.choices.join('|') !== line.choices.join('|') || priced.omitted.join('|') !== line.omitted.join('|');
      if (choiceChanged) {
        changes.push({ kind: 'option', productId: line.productId, message: `Le opzioni di ${priced.name} sono state aggiornate al catalogo attuale.` });
      }
    } catch {
      skipped.push(cartLine);
      changes.push({ kind: 'unavailable', productId: line.productId, message: `${line.name} non è più disponibile con queste scelte.` });
    }
  }

  return {
    lines,
    skipped,
    changes,
    previousTotalCents: order.totalCents,
    nextTotalCents,
    deltaCents: nextTotalCents - order.totalCents,
  };
}

export function formatMoneyDelta(cents: number) {
  const abs = Math.abs(cents);
  const value = (abs / 100).toFixed(2).replace('.', ',');
  if (cents > 0) return `+${value} €`;
  if (cents < 0) return `−${value} €`;
  return '0,00 €';
}
