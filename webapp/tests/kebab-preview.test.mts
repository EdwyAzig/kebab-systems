import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultSettings, configuredProduct } from '../lib/catalog.ts';
import { initialSelections } from '../lib/option-config.ts';
import { accompanimentPhoto, kebabShape, optionThumb, previewIngredients, previewScale, shapePhoto } from '../lib/kebab-preview.ts';

test('anteprima e carrello condividono rimozioni e aggiunte senza inventare ingredienti', () => {
  const product = configuredProduct(defaultSettings(), 'wrap-classic')!;
  const selections = initialSelections(product.optionGroups);
  selections.vegetables = ['lettuce', 'tomato']; selections.extras = ['cheese'];
  const ingredients = previewIngredients(product.optionGroups, selections);
  assert(!ingredients.some((item) => item.visual === 'onion'));
  assert(ingredients.some((item) => item.visual === 'cheese'));
  assert(!ingredients.some((item) => item.group === 'size'));
});
test('ingredienti personalizzati usano nome e icona del locale; gruppi e opzioni spenti sono esclusi', () => {
  const groups = [{ id: 'vegetables', name: 'Verdure', min: 0, max: 2, defaults: [], options: [
    { id: 'local', name: 'Pomodori del locale', icon: 'tomato', priceCents: 0, allergens: [] },
    { id: 'hidden', name: 'Nascosto', priceCents: 0, allergens: [], enabled: false },
  ] }];
  assert.deepEqual(previewIngredients(groups, { vegetables: ['local', 'hidden', 'foreign'] }), [
    { id: 'vegetables-local', name: 'Pomodori del locale', group: 'vegetables', visual: 'tomato' },
  ]);
  assert.deepEqual(previewIngredients([{ ...groups[0], enabled: false }], { vegetables: ['local'] }), []);
});
test('formati liberi scalano secondo il catalogo; una sola misura resta stabile', () => {
  const groups = [{ id: 'size', name: 'Formato', min: 1, max: 1, defaults: [], options: ['baby', 'standard', 'family'].map((id) => ({ id, name: id, priceCents: 0, allergens: [] })) }];
  assert(previewScale(groups, { size: ['baby'] }) < previewScale(groups, { size: ['family'] }));
  assert.equal(previewScale([{ ...groups[0], options: [groups[0].options[0]] }], { size: ['baby'] }), 1);
  assert.equal(previewScale([], {}), 1);
});

test('patatine del menu e bibita sono accompagnamenti distinti dalle patatine nel kebab', () => {
  const product = configuredProduct(defaultSettings(), 'kebab-menu')!;
  const selections = initialSelections(product.optionGroups);
  const ingredients = previewIngredients(product.optionGroups, selections);
  assert.equal(ingredients.filter((item) => item.group === 'side').length, 1);
  assert.equal(ingredients.filter((item) => item.group === 'drink').length, 1);
  selections.side = []; selections.drink = [];
  const withoutMeal = previewIngredients(product.optionGroups, selections);
  assert(!withoutMeal.some((item) => ['side', 'drink'].includes(item.group)));
  const classic = configuredProduct(defaultSettings(), 'wrap-classic')!;
  const inside = previewIngredients(classic.optionGroups, { extras: ['fries-inside'] });
  assert(inside.every((item) => item.group === 'extras'));
  assert.equal(inside.length, 1);
});
test('forma coerente con il prodotto e foto conservata per prodotti non rappresentabili', () => {
  assert.equal(kebabShape({ categoryId: 'kebab', photoId: 'wrap' }), 'wrap');
  assert.equal(kebabShape({ categoryId: 'kebab', photoId: 'sandwich' }), 'sandwich');
  assert.equal(kebabShape({ categoryId: 'kebab', photoId: 'kebab-box' }), 'box');
  assert.equal(kebabShape({ categoryId: 'pizza', photoId: 'wrap' }), null);
  assert.equal(kebabShape({ categoryId: 'kebab', photoId: 'upload-example' }), null);
});
test('anteprima fotografica mappa forma e accompagnamenti su asset illustrativi', () => {
  assert.equal(shapePhoto('wrap'), '/food/wrap.jpg');
  assert.equal(shapePhoto('sandwich'), '/food/sandwich.jpg');
  assert.equal(accompanimentPhoto('cola-33', 'drink'), '/food/cola-can.png');
  assert.equal(accompanimentPhoto('cola-50', 'drink'), '/food/cola-bottle.png');
  assert.equal(accompanimentPhoto('acqua', 'drink'), '/food/water.jpg');
  assert.equal(accompanimentPhoto('moretti-33', 'drink'), '/food/moretti-bottle.png');
  assert.equal(accompanimentPhoto('heineken-33', 'drink'), '/food/heineken-can.png');
  assert.equal(accompanimentPhoto('fries-small', 'side'), '/food/fries-small-box.png');
  assert.equal(accompanimentPhoto('fries-medium-plastic', 'side'), '/food/fries-medium-plastic.png');
  assert.equal(accompanimentPhoto('fries-large-box', 'side'), '/food/fries-large-box.png');
  assert.equal(optionThumb('drink', 'estathe-peach-50'), '/food/estathe-peach-bottle.png');
  assert.equal(optionThumb('drink', 'estathe-lemon-33'), '/food/estathe-lemon-can.png');
  assert.equal(optionThumb('drink', 'pepsi-33'), '/food/pepsi-can.png');
  assert.equal(optionThumb('meat', 'chicken'), null);
});

