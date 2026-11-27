import { test } from 'node:test';
import assert from 'node:assert/strict';
import { configuredProduct, defaultSettings } from '../lib/catalog.ts';
import { initialSelections } from '../lib/option-config.ts';
import { productPreview } from '../lib/product-preview.ts';
import { priceLine } from '../lib/domain.ts';

test('pizza singola conserva la sua foto; il menù compone pizza, patatine e bibita incluse', () => {
  const settings = defaultSettings();
  const pizza = configuredProduct(settings, 'pizza-diavola')!;
  const simple = productPreview(pizza, initialSelections(pizza.optionGroups));
  assert.equal(simple.photoId, 'pizza-diavola');
  assert.equal(simple.shape, null);
  assert.equal(simple.isPizza, true);
  assert.equal(simple.sides.length, 0);
  assert.equal(simple.drinks.length, 0);
  const menu = configuredProduct(settings, 'menu-pizza-margherita')!;
  const selections = initialSelections(menu.optionGroups);
  const preview = productPreview(menu, selections);
  assert.equal(preview.photoId, 'pizza-margherita');
  assert.equal(preview.isPizza, true);
  assert.deepEqual(preview.sides.map(item => item.visual), ['fries-medium']);
  assert.deepEqual(preview.drinks.map(item => item.visual), ['cola-33']);
  assert.equal(priceLine(settings, { productId: menu.id, selections, quantity: 1, note: '' }).totalCents, 800);
});

test('la composizione segue aggiunta, cambio e rimozione degli accompagnamenti della pizza', () => {
  const settings = defaultSettings();
  const pizza = configuredProduct(settings, 'pizza-diavola')!;
  const selections = initialSelections(pizza.optionGroups);
  selections.side = ['fries-large-plastic'];
  selections.drink = ['fanta-50'];
  selections.extras = ['olives'];
  const preview = productPreview(pizza, selections);
  assert.deepEqual(preview.sides.map(item => item.visual), ['fries-large-plastic']);
  assert.deepEqual(preview.drinks.map(item => item.visual), ['fanta-50']);
  assert.deepEqual(preview.extras.map(item => item.visual), ['olives']);
  const line = { productId: pizza.id, selections, quantity: 1, note: '' };
  assert.equal(priceLine(settings, line).totalCents, pizza.priceCents + 450 + 300 + 100);
  selections.side = []; selections.drink = []; selections.extras = [];
  const removed = productPreview(pizza, selections);
  assert.deepEqual([removed.sides, removed.drinks, removed.extras], [[], [], []]);
  assert.equal(removed.photoId, preview.photoId);
});

test('falafel e hamburger compongono il proprio menù senza diventare kebab', () => {
  const settings = defaultSettings();
  for (const [id, photoId] of [['menu-falafel', 'falafel-wrap'], ['menu-hamburger', 'burger']]) {
    const product = configuredProduct(settings, id)!;
    const selections = initialSelections(product.optionGroups);
    const preview = productPreview(product, selections);
    assert.equal(preview.photoId, photoId);
    assert.equal(preview.shape, null);
    assert.equal(preview.sides.length, 1);
    assert.equal(preview.drinks.length, 1);
  }
  const falafel = configuredProduct(settings, 'menu-falafel')!;
  assert.equal(productPreview(falafel, { ...initialSelections(falafel.optionGroups), size: ['sandwich'] }).photoId, 'falafel-sandwich');
});

test('la foto del locale viene conservata anche quando si sceglie il pane', () => {
  const product = configuredProduct(defaultSettings(), 'wrap-classic')!;
  product.photoId = 'upload-00000000-0000-4000-8000-000000000001';
  const preview = productPreview(product, { ...initialSelections(product.optionGroups), size: ['sandwich'] });
  assert.equal(preview.photoId, product.photoId);
  assert.equal(preview.shape, null);
});

test('la bibita in scheda passa dalla lattina alla bottiglia con il formato 50 cl', () => {
  const cola = configuredProduct(defaultSettings(), 'cola')!;
  const can = productPreview(cola, { size: ['can-33'] });
  const bottle = productPreview(cola, { size: ['bottle-50'] });
  assert.equal(can.photoId, 'cola-33');
  assert.equal(bottle.photoId, 'cola-50');
  assert.equal(productPreview(configuredProduct(defaultSettings(), 'water')!, {}).photoId, 'natural-water');
  assert.equal(productPreview(configuredProduct(defaultSettings(), 'sparkling-water')!, {}).photoId, 'sparkling-water');
});

test('ingredienti spenti o estranei non compaiono e la composizione non modifica le selezioni', () => {
  const product = configuredProduct(defaultSettings(), 'pizza-diavola')!;
  product.optionGroups.find(group => group.id === 'side')!.enabled = false;
  product.optionGroups.find(group => group.id === 'drink')!.options.find(option => option.id === 'cola-33')!.enabled = false;
  const selections = { side: ['fries-medium'], drink: ['cola-33', 'foreign'], extras: [] };
  const before = structuredClone(selections);
  const preview = productPreview(product, selections);
  assert.equal(preview.sides.length, 0);
  assert.equal(preview.drinks.length, 0);
  assert.deepEqual(selections, before);
});
