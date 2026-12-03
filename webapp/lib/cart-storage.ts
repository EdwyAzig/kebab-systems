import type { CartLine } from './domain.ts';

export const CART_SESSION_KEY = 'kebab-studio-cart';
export const PICKUP_NAME_KEY = 'kebab-studio-pickup-name';
export const REMEMBER_NAME_KEY = 'kebab-studio-remember-name';

function cartKey() { if (typeof window === 'undefined') return CART_SESSION_KEY; return `${CART_SESSION_KEY}:${window.location.pathname}`; }

function isCartLine(value: unknown): value is CartLine {
  if (!value || typeof value !== 'object') return false;
  const line = value as CartLine;
  return (
    typeof line.productId === 'string' &&
    Number.isInteger(line.quantity) &&
    line.quantity >= 1 &&
    line.quantity <= 20 &&
    line.selections &&
    typeof line.selections === 'object' &&
    !Array.isArray(line.selections) &&
    typeof line.note === 'string'
  );
}

export function loadCart(): CartLine[] {
  try {
    const raw = sessionStorage.getItem(cartKey());
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isCartLine).slice(0, 30);
  } catch {
    return [];
  }
}

export function saveCart(cart: CartLine[]) {
  try {
    if (cart.length === 0) sessionStorage.removeItem(cartKey());
    else sessionStorage.setItem(cartKey(), JSON.stringify(cart));
  } catch {
    /* Private mode may block storage. */
  }
}

export function clearCartStorage() {
  try {
    sessionStorage.removeItem(cartKey());
  } catch {
    /* ignore */
  }
}

export function loadRememberedName(): { name: string; remember: boolean } {
  try {
    const remember = localStorage.getItem(REMEMBER_NAME_KEY) === '1';
    const name = remember ? (localStorage.getItem(PICKUP_NAME_KEY) ?? '') : '';
    return { name: name.slice(0, 50), remember };
  } catch {
    return { name: '', remember: false };
  }
}

export function persistPickupName(name: string, remember: boolean) {
  try {
    if (remember && name.trim()) {
      localStorage.setItem(REMEMBER_NAME_KEY, '1');
      localStorage.setItem(PICKUP_NAME_KEY, name.trim().slice(0, 50));
    } else {
      localStorage.setItem(REMEMBER_NAME_KEY, '0');
      localStorage.removeItem(PICKUP_NAME_KEY);
    }
  } catch {
    /* ignore */
  }
}
