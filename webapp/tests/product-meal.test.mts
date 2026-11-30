import { test } from 'node:test';
import assert from 'node:assert/strict';
import { configuredProduct, defaultSettings, mergeStoredSettings } from '../lib/catalog.ts';
import { configureProductMeal, productMealEnabled, setProductMeal } from '../lib/product-meal.ts';
import { initialSelections } from '../lib/option-config.ts';
import { priceLine, validateSettings } from '../lib/domain.ts';

test('il gestore abilita gli abbinamenti sul piatto senza creare un altro prodotto', () => {
  const settings = defaultSettings();
  const before = structuredClone(settings);
  const id = 'grill-chicken-breast';
  const next = setProductMeal(settings, id, true);
  assert.deepEqual(settings, before);
  assert.equal(next.customProducts.length, settings.customProducts.length);
  assert.equal(Object.keys(next.products).length, Object.keys(settings.products).length);
  assert.equal(next.products[id].name, settings.products[id].name);
  assert.equal(next.products[id].priceCents, settings.products[id].priceCents);
  assert(productMealEnabled(next.products[id]));
  const clean = mergeStoredSettings(validateSettings(next));
  const product = configuredProduct(clean, id)!;
  const selections = initialSelections(product.optionGroups);
  assert.deepEqual(selections.side, []);
  assert.deepEqual(selections.drink, []);
  const line = { productId: id, quantity: 1, note: '', selections };
  assert.equal(priceLine(clean, line).totalCents, product.priceCents);
  selections.side = ['fries-medium'];
  selections.drink = ['orange-juice'];
  assert.equal(priceLine(clean, line).totalCents, product.priceCents + 350 + 250);
});

test('disabilitare il menù nasconde il passaggio e impedisce gli abbinamenti sul server, conservando le scelte', () => {
  let settings = defaultSettings();
  const id = 'pizza-prosciutto';
  settings.products[id].optionGroups.find(group => group.id === 'drink')!.options[0].priceCents = 275;
  const choices = structuredClone(settings.products[id].optionGroups.find(group => group.id === 'drink')!.options);
  settings = setProductMeal(settings, id, false);
  const clean = mergeStoredSettings(validateSettings(settings));
  assert(!productMealEnabled(clean.products[id]));
  const product = configuredProduct(clean, id)!;
  assert(!product.optionGroups.some(group => ['side', 'drink'].includes(group.id)));
  assert.throws(() => priceLine(clean, { productId: id, quantity: 1, note: '', selections: { ...initialSelections(product.optionGroups), drink: ['cola-33'] } }), /sconosciuto/);
  const enabled = setProductMeal(clean, id, true);
  assert.deepEqual(enabled.products[id].optionGroups.find(group => group.id === 'drink')!.options.map(option => ({ ...option, enabled: option.enabled !== false })), choices.map(option => ({ ...option, enabled: option.enabled !== false })));
  assert(!enabled.products[id].optionGroups.some(group => ['side', 'drink'].includes(group.id) && group.min !== 0));
});

test('la scelta del gestore vale anche per un prodotto libero e rispetta confezioni e disponibilità', () => {
  let settings = defaultSettings(); settings.friesPackaging = 'plastic';
  const id = 'custom-00000000-0000-4000-8000-000000000060';
  settings.customProducts.push({ id, categoryId: 'bakery' });
  settings.enabledCategories.push('bakery');
  settings.products[id] = { ...structuredClone(settings.products.farinata), enabled: true, name: 'Farinata della casa' };
  settings.products['wrap-classic'].optionGroups.find(group => group.id === 'drink')!.options.find(option => option.id === 'orange-juice')!.enabled = false;
  settings = setProductMeal(settings, id, true);
  const product = configuredProduct(mergeStoredSettings(validateSettings(settings)), id)!;
  const side = product.optionGroups.find(group => group.id === 'side')!;
  assert(side.options.every(option => option.id.endsWith('-plastic')));
  assert.equal(product.optionGroups.find(group => group.id === 'drink')!.options.find(option => option.id === 'orange-juice')!.enabled, false);
  assert.equal(settings.customProducts.length, 1);
  assert.throws(() => setProductMeal(settings, 'cola', true));
  assert.throws(() => setProductMeal(settings, 'kebab-menu', false));
  const fallback = configureProductMeal(settings.products.farinata, true);
  assert(fallback.optionGroups.some(group => group.id === 'drink'));
});

test('pizza kebap e piatti offrono verdure, cavolo rosso e salse con prezzi ricalcolati', () => {
  const settings = defaultSettings();
  for (const productId of ['pizza-kebab', 'menu-pizza-kebab', 'grill-mixed', 'grill-chicken-breast']) {
    const product = configuredProduct(settings, productId)!;
    const selections = initialSelections(product.optionGroups);
    selections.vegetables = ['lettuce', 'tomato', 'onion', 'cabbage'];
    selections.sauces = ['yogurt'];
    const result = priceLine(settings, { productId, selections, quantity: 1, note: '' });
    assert.equal(result.totalCents, product.priceCents);
    assert(result.choices.includes('Cavolo rosso'));
    assert(result.allergens.includes('milk'));
  }
});

test('catalogo 14 aggiunge solo le nuove scelte alle ricette ancora standard e migra una volta sola', () => {
  const stored = defaultSettings(); stored.catalogVersion = 13;
  for (const id of ['grill-mixed', 'grill-chicken-breast']) stored.products[id].optionGroups = stored.products[id].optionGroups.filter(group => group.id !== 'vegetables');
  for (const id of ['pizza-kebab', 'menu-pizza-kebab']) {
    const group = stored.products[id].optionGroups.find(group => group.id === 'vegetables')!;
    group.options = group.options.filter(option => option.id !== 'cabbage'); group.max = 3;
  }
  // validateSettings emits the current version: exercise the stored version explicitly.
  const next = mergeStoredSettings({ ...validateSettings(stored), catalogVersion: 13 });
  assert.equal(next.catalogVersion, 15);
  assert(next.products['grill-mixed'].optionGroups.some(group => group.id === 'vegetables'));
  assert(next.products['pizza-kebab'].optionGroups.find(group => group.id === 'vegetables')!.options.some(option => option.id === 'cabbage'));
  assert.deepEqual(mergeStoredSettings(next).products, next.products);
  const custom = structuredClone(stored);
  custom.products['grill-mixed'].optionGroups[0].options[0].name = 'Salsa della casa';
  const groups = structuredClone(custom.products['grill-mixed'].optionGroups);
  assert.deepEqual(mergeStoredSettings(custom).products['grill-mixed'].optionGroups, groups);
});
