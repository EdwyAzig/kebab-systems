import { test } from 'node:test';
import assert from 'node:assert/strict';
import { catalogProducts, configuredProduct, defaultSettings, mergeStoredSettings } from '../lib/catalog.ts';
import { priceLine, validateSettings } from '../lib/domain.ts';
import { initialSelections } from '../lib/option-config.ts';
import { productPreview } from '../lib/product-preview.ts';
import { drinkOptionAvailable } from '../lib/drink-availability.ts';

test('Ayran su No scompare come prodotto e come abbinamento, anche dopo salvataggio e ricarica', () => {
  const stored = defaultSettings();
  stored.products.ayran.enabled = false;
  stored.products['kebab-menu'].optionGroups.find(group => group.id === 'drink')!.defaults = ['ayran'];
  const settings = mergeStoredSettings(validateSettings(stored));
  const before = structuredClone(settings);
  assert.equal(configuredProduct(settings, 'ayran')!.available, false);
  for (const id of ['kebab-menu', 'wrap-classic', 'pizza-prosciutto', 'menu-pizza-kebab']) {
    const product = configuredProduct(settings, id)!;
    const drink = product.optionGroups.find(group => group.id === 'drink')!;
    assert.equal(drink.options.find(option => option.id === 'ayran')!.enabled, false);
    const selections = initialSelections(product.optionGroups);
    assert(!productPreview(product, selections).drinks.some(item => item.visual === 'ayran'));
    assert.throws(() => priceLine(settings, { productId: id, quantity: 1, note: '', selections: { ...selections, drink: ['ayran'] } }), /disponibile/);
  }
  assert.deepEqual(settings, before);
});

test('No sul formato 33 cl disattiva solo quel formato anche negli abbinamenti', () => {
  const settings = defaultSettings();
  const formats = settings.products.cola.optionGroups.find(group => group.id === 'size')!;
  formats.options.find(option => option.id === 'can-33')!.enabled = false;
  const menu = configuredProduct(settings, 'kebab-menu')!;
  const drink = menu.optionGroups.find(group => group.id === 'drink')!;
  assert.equal(drink.options.find(option => option.id === 'cola-33')!.enabled, false);
  assert.notEqual(drink.options.find(option => option.id === 'cola-50')!.enabled, false);
  const selections = { ...initialSelections(menu.optionGroups), drink: ['cola-50'] };
  assert.equal(priceLine(settings, { productId: menu.id, quantity: 1, note: '', selections }).totalCents, 850);
  assert.throws(() => priceLine(settings, { productId: menu.id, quantity: 1, note: '', selections: { ...selections, drink: ['cola-33'] } }), /disponibile/);
});

test('riattivare una bevanda ripristina l’offerta mantenendo i No e i prezzi specifici di ogni prodotto', () => {
  const settings = defaultSettings();
  const source = settings.products['kebab-menu'].optionGroups.find(group => group.id === 'drink')!.options.find(option => option.id === 'ayran')!;
  source.priceCents = 125;
  settings.products['menu-pizza-kebab'].optionGroups.find(group => group.id === 'drink')!.options.find(option => option.id === 'ayran')!.enabled = false;
  settings.products.ayran.enabled = false;
  assert.equal(configuredProduct(settings, 'kebab-menu')!.optionGroups.find(group => group.id === 'drink')!.options.find(option => option.id === 'ayran')!.enabled, false);
  settings.products.ayran.enabled = true;
  const menu = configuredProduct(settings, 'kebab-menu')!;
  const option = menu.optionGroups.find(group => group.id === 'drink')!.options.find(option => option.id === 'ayran')!;
  assert.notEqual(option.enabled, false);
  assert.equal(option.priceCents, 125);
  assert.equal(configuredProduct(settings, 'menu-pizza-kebab')!.optionGroups.find(group => group.id === 'drink')!.options.find(option => option.id === 'ayran')!.enabled, false);
});

test('senza bevande disponibili il menù obbligatorio non si può ordinare, il prodotto singolo resta disponibile', () => {
  const settings = defaultSettings();
  for (const product of catalogProducts(settings).filter(item => item.categoryId === 'drinks')) settings.products[product.id].enabled = false;
  const menu = configuredProduct(settings, 'kebab-menu')!;
  assert.equal(menu.available, false);
  assert.throws(() => priceLine(settings, { productId: menu.id, quantity: 1, note: '', selections: initialSelections(menu.optionGroups) }), /disponibile/);
  const pizza = configuredProduct(settings, 'pizza-prosciutto')!;
  assert.equal(pizza.available, true);
  assert(!pizza.optionGroups.some(group => group.id === 'drink'));
  assert.equal(priceLine(settings, { productId: pizza.id, quantity: 1, note: '', selections: initialSelections(pizza.optionGroups) }).totalCents, pizza.priceCents);
});

test('le bevande personalizzate non collegate a una scheda conservano la disponibilità del prodotto', () => {
  const settings = defaultSettings();
  const option = { id: 'homemade-tamarind', name: 'Tamarindo della casa', priceCents: 275, allergens: [] };
  const catalog = catalogProducts(settings);
  assert.equal(drinkOptionAvailable(option, settings, catalog), true);
  assert.equal(drinkOptionAvailable({ ...option, enabled: false }, settings, catalog), false);
  settings.products.water.enabled = false;
  assert.equal(drinkOptionAvailable({ ...option, id: 'natural-water' }, settings, catalog), false);
});
