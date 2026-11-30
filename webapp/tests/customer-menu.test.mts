import { test } from 'node:test';
import assert from 'node:assert/strict';
import { categories, catalogProducts, configuredProduct, defaultSettings } from '../lib/catalog.ts';
import { customerMenuSections, filterCustomerMenu } from '../lib/customer-menu.ts';

function availableMenu() {
  const settings = defaultSettings();
  return catalogProducts(settings).map((item) => configuredProduct(settings, item.id)!).filter((item) => item.available);
}

test('i piatti di carne e vegetariani condividono la destinazione e mantengono i gruppi', () => {
  const settings = defaultSettings();
  settings.enabledCategories.push('vegetarian');
  settings.products['falafel-plate'].enabled = true;
  const items = catalogProducts(settings).map((item) => configuredProduct(settings, item.id)!).filter((item) => item.available);
  const before = structuredClone(items);
  const sections = customerMenuSections(items, categories);
  const plates = sections.find((section) => section.id === 'plates')!;
  assert.equal(plates.name, 'Piatti');
  assert(plates.items.some((item) => item.id === 'falafel-plate'));
  assert.deepEqual(plates.groups.map((group) => group.id), ['plates', 'vegetarian']);
  assert(!sections.some((section) => section.id === 'vegetarian'));
  assert.deepEqual(items, before);
});

test('farinata e focacce vengono dopo il forno e prima di piatti, dolci e bevande', () => {
  const settings = defaultSettings();
  settings.enabledCategories.push('bakery');
  settings.products.farinata.enabled = true;
  const items = catalogProducts(settings).map((item) => configuredProduct(settings, item.id)!).filter((item) => item.available);
  const ids = customerMenuSections(items, categories).map((section) => section.id);
  assert(ids.indexOf('bakery') > ids.indexOf('calzone'));
  assert(ids.indexOf('bakery') < ids.indexOf('plates'));
  assert(ids.indexOf('bakery') < ids.indexOf('drinks'));
  assert.equal(ids.at(-1), 'drinks');
  assert.equal(customerMenuSections([], categories).length, 0);
  const allowed = categories.filter((category) => category.id !== 'bakery');
  assert(!customerMenuSections(items, allowed).some((section) => section.id === 'bakery'));
});

test('ricerca falafel su tutto il menù con panino, menù e tacos', () => {
  const results = filterCustomerMenu(availableMenu(), 'falafel');
  for (const id of ['falafel-wrap', 'menu-falafel', 'tacos-falafel']) assert(results.some((item) => item.id === id));
  assert(!results.some((item) => item.id === 'pizza-margherita'));
});

test('parole parziali, accenti, ingredienti e preposizioni nella ricerca cliente', () => {
  const items = availableMenu();
  assert.deepEqual(filterCustomerMenu(items, 'pizza alla diàv').map((item) => item.id), ['pizza-diavola']);
  assert(filterCustomerMenu(items, 'pomod mozz', 'pizza').length > 1);
  assert.equal(filterCustomerMenu(items, 'inesistente xyz').length, 0);
});

test('cambio categoria e ricerca rispettano soltanto il catalogo disponibile', () => {
  const settings = defaultSettings();
  settings.products['falafel-wrap'].enabled = false;
  settings.enabledCategories = settings.enabledCategories.filter((id) => id !== 'tacos');
  const items = catalogProducts(settings).map((item) => configuredProduct(settings, item.id)!).filter((item) => item.available);
  const results = filterCustomerMenu(items, 'falafel');
  assert(!results.some((item) => item.id === 'falafel-wrap' || item.categoryId === 'tacos'));
  assert(results.some((item) => item.id === 'menu-falafel'));
  assert(filterCustomerMenu(items, '', 'drinks').every((item) => item.categoryId === 'drinks'));
  assert.equal(filterCustomerMenu([], '').length, 0);
});

test('ricerca sul nome corrente del locale senza ripristinare il nome del modello', () => {
  const items = availableMenu().map((item) => item.id === 'falafel-wrap' ? { ...item, name: 'Panino Ceci della Casa', ingredients: 'Ceci e insalata', description: 'Ricetta del locale' } : item);
  const before = structuredClone(items);
  assert(filterCustomerMenu(items, 'ceci casa').some((item) => item.id === 'falafel-wrap'));
  assert(!filterCustomerMenu(items, 'falafel').some((item) => item.id === 'falafel-wrap'));
  assert.deepEqual(items, before);
});
