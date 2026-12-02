import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultSettings, configuredProduct } from '../lib/catalog.ts';
import { initialSelections } from '../lib/option-config.ts';
import { accompanimentPhoto, displayPhotoId, drinkFormatPhotoId, kebabShape, optionThumb, previewIngredients, previewScale, productPhotoSrc, shapePhoto } from '../lib/kebab-preview.ts';
import { drinkShelves } from '../lib/drink-shelves.ts';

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
  assert.equal(kebabShape({ categoryId: 'kebab', photoId: 'menu-wrap' }), 'wrap');
  assert.equal(kebabShape({ categoryId: 'kebab', photoId: 'menu-sandwich' }), 'sandwich');
  assert.equal(kebabShape({ categoryId: 'kebab', photoId: 'kebab-sandwich' }), 'sandwich');
  assert.equal(kebabShape({ categoryId: 'kebab', photoId: 'falafel-wrap' }), null);
  assert.equal(kebabShape({ categoryId: 'menus', photoId: 'falafel-wrap' }, { size: ['wrap'] }), null);
  assert.equal(kebabShape({ categoryId: 'kebab', photoId: 'falafel-wrap' }, { size: ['sandwich'] }), null);
  assert.equal(kebabShape({ categoryId: 'menus', photoId: 'menu-wrap' }, { size: ['wrap'] }), 'wrap');
  assert.equal(displayPhotoId({ photoId: 'falafel-wrap' }), 'falafel-wrap');
  assert.equal(displayPhotoId({ photoId: 'falafel-wrap' }, { size: ['sandwich'] }), 'falafel-sandwich');
  assert.equal(displayPhotoId({ photoId: 'falafel-sandwich' }, { size: ['wrap'] }), 'falafel-wrap');
  const menuFalafel = configuredProduct(defaultSettings(), 'menu-falafel')!;
  assert.equal(menuFalafel.photoId, 'falafel-wrap');
  assert.equal(kebabShape(menuFalafel, initialSelections(menuFalafel.optionGroups)), null);
  assert.equal(displayPhotoId(menuFalafel, { size: ['sandwich'] }), 'falafel-sandwich');
});
test('anteprima fotografica mappa forma e accompagnamenti su asset illustrativi', () => {
  assert.equal(shapePhoto('wrap'), '/food/wrap.webp');
  assert.equal(shapePhoto('sandwich'), '/food/sandwich_2.webp');
  assert.equal(accompanimentPhoto('cola-33', 'drink'), '/food/cola-can.webp');
  assert.equal(accompanimentPhoto('orange-juice', 'drink'), '/food/orange-juice.webp');
  assert.equal(accompanimentPhoto('cola-50', 'drink'), '/food/cola-bottle.webp');
  assert.equal(accompanimentPhoto('acqua', 'drink'), '/food/natural-water.webp');
  assert.equal(accompanimentPhoto('moretti-33', 'drink'), '/food/moretti-bottle-33cl.webp');
  assert.equal(accompanimentPhoto('moretti-66', 'drink'), '/food/moretti-bottle.webp');
  assert.equal(accompanimentPhoto('heineken-33', 'drink'), '/food/heineken-can.webp');
  assert.equal(accompanimentPhoto('peroni-33', 'drink'), '/food/peroni-33cl.webp');
  assert.equal(accompanimentPhoto('peroni-66', 'drink'), '/food/peroni-66cl.webp');
  assert.equal(accompanimentPhoto('becks-33', 'drink'), '/food/becks.webp');
  assert.equal(accompanimentPhoto('corona-33', 'drink'), '/food/corona.webp');
  assert.equal(accompanimentPhoto('tuborg-33', 'drink'), '/food/tuborg.webp');
  assert.equal(accompanimentPhoto('ichnusa-33', 'drink'), '/food/ichnusa.webp');
  assert.equal(productPhotoSrc('moretti'), '/food/moretti-bottle-33cl.webp');
  assert.equal(productPhotoSrc('peroni'), '/food/peroni-33cl.webp');
  assert.equal(drinkFormatPhotoId('peroni', 'bottle-66'), 'peroni-66');
  assert.equal(productPhotoSrc('peroni-66'), '/food/peroni-66cl.webp');
  assert.equal(accompanimentPhoto('fries-small', 'side'), '/food/fries-small-box.webp');
  assert.equal(accompanimentPhoto('fries-medium-plastic', 'side'), '/food/fries-medium-plastic.webp');
  assert.equal(accompanimentPhoto('fries-large-box', 'side'), '/food/fries-large-box.webp');
  assert.equal(optionThumb('drink', 'estathe-peach-50'), '/food/estathe-peach-bottle.webp');
  assert.equal(optionThumb('drink', 'estathe-lemon-33'), '/food/estathe-lemon-can.webp');
  assert.equal(optionThumb('drink', 'pepsi-33'), '/food/pepsi-can.webp');
  assert.equal(optionThumb('meat', 'chicken'), null);
  assert.equal(productPhotoSrc('fanta'), '/food/fanta-can.webp');
  assert.equal(productPhotoSrc('orange-juice'), '/food/orange-juice.webp');
  assert.equal(productPhotoSrc('water'), '/food/natural-water.webp');
  assert.equal(productPhotoSrc('natural-water'), '/food/natural-water.webp');
  assert.equal(productPhotoSrc('sparkling-water'), '/food/sparkling-water.webp');
  assert.equal(accompanimentPhoto('acqua', 'drink'), '/food/natural-water.webp');
  assert.equal(accompanimentPhoto('sparkling-water', 'drink'), '/food/sparkling-water.webp');
  assert.equal(productPhotoSrc('fries-medium'), '/food/fries-medium-box.webp');
  assert.equal(productPhotoSrc('estathe-peach'), '/food/estathe-peach-can.webp');
  assert.equal(drinkFormatPhotoId('cola', 'can-33'), 'cola-33');
  assert.equal(drinkFormatPhotoId('cola', 'bottle-50'), 'cola-50');
  assert.equal(drinkFormatPhotoId('fanta', 'bottle-50'), 'fanta-50');
  assert.equal(displayPhotoId({ photoId: 'cola', categoryId: 'drinks' }, { size: ['can-33'] }), 'cola-33');
  assert.equal(displayPhotoId({ photoId: 'cola', categoryId: 'drinks' }, { size: ['bottle-50'] }), 'cola-50');
  assert.equal(displayPhotoId({ photoId: 'natural-water', categoryId: 'drinks' }), 'natural-water');
  assert.equal(productPhotoSrc(displayPhotoId({ photoId: 'cola', categoryId: 'drinks' }, { size: ['bottle-50'] })!), '/food/cola-bottle.webp');
});
test('le bevande del menu stanno in sezioni e i formati della stessa bibita restano insieme', () => {
  const product = configuredProduct(defaultSettings(), 'wrap-classic')!;
  const drink = product.optionGroups.find((group) => group.id === 'drink')!;
  const shelves = drinkShelves(drink.options);
  assert.deepEqual(shelves.map((shelf) => shelf.name), ['Bibite', 'Tè', 'Succhi', 'Acqua', 'Ayran', 'Birre']);
  const cola = shelves[0].items.find((item) => item.id === 'cola')!;
  assert.equal(cola.name, 'Coca-Cola');
  assert.deepEqual(cola.sizes.map((size) => size.id), ['cola-33', 'cola-50']);
  assert.equal(cola.sizes[1].priceCents - cola.sizes[0].priceCents, 50);
  const moretti = shelves.find((shelf) => shelf.id === 'beer')!.items.find((item) => item.id === 'moretti')!;
  assert.deepEqual(moretti.sizes.map((size) => size.id), ['moretti-33', 'moretti-66']);
  assert.equal(moretti.sizes[1].priceCents - moretti.sizes[0].priceCents, 150);
  const juice = shelves.find((shelf) => shelf.id === 'juice')!;
  assert.deepEqual(juice.items.map((item) => item.id), ['orange-juice']);
  const hidden = drinkShelves([{ id: 'cola-33', name: 'Coca-Cola · 33 cl', priceCents: 250, allergens: [], enabled: false }, { id: 'cola-50', name: 'Coca-Cola · 50 cl', priceCents: 300, allergens: [] }, { id: 'chinotto', name: 'Chinotto', priceCents: 200, allergens: [] }]);
  assert.equal(hidden[0].items[0].sizes.length, 1);
  assert.equal(hidden.at(-1)?.name, 'Altro');
});

