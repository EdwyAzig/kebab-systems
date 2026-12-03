import type { Settings } from './catalog';
import { defaultSettings } from './catalog';
import type { Order, OrderLine } from './domain';
import type { FriesPackaging } from './menu-editing';
import demoMenuEnablement from '../data/demo-menu-enablement.json' with { type: 'json' };

/** Linee tipiche viste nella demo locale Istanbul Kebab. */
function line(partial: Partial<OrderLine> & Pick<OrderLine, 'productId' | 'name' | 'unitPriceCents' | 'choices'>): OrderLine {
  const quantity = partial.quantity ?? 1;
  return {
    quantity,
    note: '',
    selections: {},
    omitted: [],
    allergens: [],
    mayContain: [],
    allergensConfirmed: false,
    totalCents: (partial.unitPriceCents ?? 0) * quantity,
    ...partial,
  };
}

/**
 * Ordini standard per la demo kebabberia.
 * Derivati dagli ordini reali del D1 locale (Kebap, Falafel, menù pizza, pizza kebap),
 * con nomi cliente presentabili e stati misti così la board cucina non parte vuota.
 */
export function buildDemoSeedOrders(now = Date.now(), workspaceId = ''): Order[] {
  const iso = (offsetMs: number) => new Date(now + offsetMs).toISOString();
  const minute = 60_000;

  return [
    {
      id: 'demo-seed-received-1',
      code: 'ADEM01',
      pickupNumber: 7,
      createdAt: iso(-2 * minute),
      status: 'received',
      paymentStatus: 'unpaid',
      statusAt: { received: iso(-2 * minute) },
      totalCents: 1150,
      customerName: 'Marco',
      pickup: iso(14 * minute),
      version: 1,
      channel: 'web',
      lines: [
        line({
          productId: 'wrap-classic',
          name: 'Kebap',
          unitPriceCents: 1150,
          selections: {
            size: ['wrap'],
            vegetables: ['lettuce', 'onion'],
            sauces: ['yogurt'],
            extras: ['fries-inside'],
            side: ['fries-medium-plastic'],
            drink: ['sprite-50'],
          },
          choices: ['Arrotolato', 'Insalata', 'Cipolla', 'Salsa yogurt', 'Patatine dentro', 'Medie in plastica', 'Sprite · 50 cl'],
          omitted: ['Senza pomodoro'],
          allergens: ['gluten', 'sesame', 'milk'],
        }),
      ],
    },
    {
      id: 'demo-seed-preparing-1',
      code: 'ADEM02',
      pickupNumber: 8,
      createdAt: iso(-8 * minute),
      status: 'preparing',
      paymentStatus: 'unpaid',
      statusAt: { received: iso(-8 * minute), preparing: iso(-5 * minute) },
      totalCents: 1000,
      customerName: 'Sara',
      customerNote: 'Tagliare l’arrotolato a metà.',
      pickup: iso(7 * minute),
      version: 2,
      channel: 'web',
      prepDone: [0],
      lines: [
        line({
          productId: 'falafel-wrap',
          name: 'Falafel',
          quantity: 2,
          unitPriceCents: 500,
          selections: {
            size: ['wrap'],
            meat: ['falafel'],
            vegetables: ['lettuce', 'tomato', 'onion'],
            sauces: ['yogurt'],
          },
          choices: ['Arrotolato', 'Falafel', 'Insalata', 'Pomodoro', 'Cipolla', 'Salsa yogurt'],
          allergens: ['gluten', 'sesame'],
        }),
      ],
    },
    {
      id: 'demo-seed-ready-1',
      code: 'ADEM03',
      pickupNumber: 6,
      createdAt: iso(-18 * minute),
      status: 'ready',
      paymentStatus: 'unpaid',
      statusAt: {
        received: iso(-18 * minute),
        preparing: iso(-12 * minute),
        ready: iso(-4 * minute),
      },
      totalCents: 800,
      customerName: 'Luca',
      pickup: iso(-3 * minute),
      version: 3,
      channel: 'counter',
      lines: [
        line({
          productId: 'menu-pizza-margherita',
          name: 'Menù Pizza Margherita',
          unitPriceCents: 800,
          selections: {
            side: ['fries-included'],
            drink: ['cola-33'],
          },
          choices: ['Patatine fritte', 'Coca-Cola · 33 cl'],
          allergens: ['gluten', 'milk'],
        }),
      ],
    },
    {
      id: 'demo-seed-collected-1',
      code: 'ADEM04',
      pickupNumber: 4,
      createdAt: iso(-3 * 60 * minute),
      status: 'collected',
      paymentStatus: 'paid',
      statusAt: {
        received: iso(-3 * 60 * minute),
        preparing: iso(-170 * minute),
        ready: iso(-155 * minute),
        collected: iso(-150 * minute),
      },
      totalCents: 1250,
      customerName: 'Andrea',
      pickup: iso(-155 * minute),
      version: 4,
      channel: 'web',
      lines: [
        line({
          productId: 'wrap-classic',
          name: 'Kebap',
          unitPriceCents: 1250,
          selections: {
            size: ['sandwich'],
            vegetables: ['lettuce', 'tomato', 'onion', 'cabbage'],
            sauces: ['yogurt', 'mayo'],
            extras: ['fries-inside'],
            side: ['fries-large-plastic'],
            drink: ['corona-33'],
          },
          choices: [
            'Panino',
            'Insalata',
            'Pomodoro',
            'Cipolla',
            'Cavolo',
            'Salsa yogurt',
            'Maionese',
            'Patatine dentro',
            'Grandi in plastica',
            'Corona · 33 cl',
          ],
          allergens: ['gluten', 'sesame', 'milk', 'eggs', 'sulphites'],
        }),
      ],
    },
    {
      id: 'demo-seed-collected-2',
      code: 'ADEM05',
      pickupNumber: 5,
      createdAt: iso(-90 * minute),
      status: 'collected',
      paymentStatus: 'unpaid',
      statusAt: {
        received: iso(-90 * minute),
        preparing: iso(-75 * minute),
        ready: iso(-60 * minute),
        collected: iso(-55 * minute),
      },
      totalCents: 2600,
      customerName: 'Flavio',
      pickup: iso(-60 * minute),
      version: 4,
      channel: 'web',
      lines: [
        line({
          productId: 'falafel-wrap',
          name: 'Falafel',
          quantity: 2,
          unitPriceCents: 500,
          selections: {
            size: ['wrap'],
            meat: ['falafel'],
            vegetables: ['lettuce', 'tomato', 'onion'],
            sauces: ['yogurt'],
          },
          choices: ['Arrotolato', 'Falafel', 'Insalata', 'Pomodoro', 'Cipolla', 'Salsa yogurt'],
          allergens: ['gluten', 'sesame'],
        }),
        line({
          productId: 'menu-pizza-margherita',
          name: 'Menù Pizza Margherita',
          quantity: 1,
          unitPriceCents: 800,
          selections: { side: ['fries-included'], drink: ['cola-33'] },
          choices: ['Patatine fritte', 'Coca-Cola · 33 cl'],
          allergens: ['gluten', 'milk'],
        }),
        line({
          productId: 'menu-pizza-margherita',
          name: 'Menù Pizza Margherita',
          quantity: 1,
          unitPriceCents: 800,
          selections: { side: ['fries-included'], drink: ['cola-33'] },
          choices: ['Patatine fritte', 'Coca-Cola · 33 cl'],
          allergens: ['gluten', 'milk'],
        }),
      ],
    },
    {
      id: 'demo-seed-rejected-1',
      code: 'ADEM06',
      pickupNumber: 3,
      createdAt: iso(-5 * 60 * minute),
      status: 'rejected',
      paymentStatus: 'unpaid',
      statusAt: { received: iso(-5 * 60 * minute), rejected: iso(-295 * minute) },
      totalCents: 800,
      customerName: 'Giulia',
      pickup: iso(-280 * minute),
      rejectionReason: 'Ingrediente esaurito: mozzarella.',
      version: 2,
      channel: 'web',
      lines: [
        line({
          productId: 'menu-pizza-margherita',
          name: 'Menù Pizza Margherita',
          unitPriceCents: 800,
          selections: { side: ['fries-included'], drink: ['cola-33'] },
          choices: ['Patatine fritte', 'Coca-Cola · 33 cl'],
          allergens: ['gluten', 'milk'],
        }),
      ],
    },
  ].map(order => ({ ...order, id: workspaceId ? `${order.id}:${workspaceId}` : order.id })) as Order[];
}

export function isDemoSeedOrderId(id: string) {
  return id.startsWith('demo-seed-');
}

/**
 * Menù demo allineato al locale Istanbul su D1 (~56 prodotti), non al catalogo
 * di partenza «tutto aperto» (pide, tacos, grill, calzone, panini extra).
 */
export function buildDemoSeedSettings(): Settings {
  const base = defaultSettings();
  const enabled = new Set(demoMenuEnablement.enabledProductIds);
  const products = Object.fromEntries(
    Object.entries(base.products).map(([id, product]) => [id, { ...product, enabled: enabled.has(id) }]),
  );
  return {
    ...base,
    friesPackaging: demoMenuEnablement.friesPackaging as FriesPackaging,
    enabledCategories: [...demoMenuEnablement.enabledCategories],
    customProducts: [],
    products,
  };
}

/** Il menu di partenza D16 include calzone/tacos e le pide: la demo curata no. */
export function looksLikeFullStarterMenu(settings: Settings): boolean {
  const cats = settings.enabledCategories ?? [];
  if (!cats.includes('tacos') && !cats.includes('calzone')) return false;
  return Boolean(settings.products['pide-cheese']?.enabled || settings.products['lahmacun']?.enabled);
}
