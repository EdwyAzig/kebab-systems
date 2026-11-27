import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultSettings } from '../lib/catalog.ts';
import { searchMenu } from '../lib/menu-search.ts';

test('trova Pizza Diavola scrivendo pizza alla diavola e parole parziali', () => {
  const settings = defaultSettings();
  assert.deepEqual(searchMenu(settings, 'pizza alla diavola', 'pizza').map((item) => item.id), ['pizza-diavola']);
  assert(searchMenu(settings, ' DIÀV ', 'pizza').some((item) => item.id === 'pizza-diavola'));
});

test('la libreria include tutti i modelli della categoria, anche disattivati', () => {
  const settings = defaultSettings();
  settings.products['pizza-diavola'].enabled = false;
  settings.enabledCategories = [];
  const results = searchMenu(settings, '', 'pizza');
  assert(results.length > 1);
  assert(results.every((item) => item.categoryId === 'pizza'));
  assert(results.some((item) => item.id === 'pizza-diavola'));
  assert.equal(searchMenu(settings, 'pizza alla diavola', 'drinks').length, 0);
});

test('cerca per nome originale, nome del locale e ingredienti senza modificare la scheda', () => {
  const settings = defaultSettings();
  settings.products['pizza-diavola'].name = 'La focosa della casa';
  settings.products['pizza-diavola'].ingredients = 'Pomodoro, nduja e mozzarella';
  const before = structuredClone(settings);
  assert(searchMenu(settings, 'pizza alla diavola').some((item) => item.id === 'pizza-diavola'));
  assert(searchMenu(settings, 'focosa').some((item) => item.id === 'pizza-diavola'));
  assert(searchMenu(settings, 'nduja mozz').some((item) => item.id === 'pizza-diavola'));
  assert.deepEqual(settings, before);
});

test('trova i prodotti personalizzati e gestisce le ricerche senza risultati', () => {
  const settings = defaultSettings();
  settings.customProducts.push({ id: 'custom-test', categoryId: 'pizza' });
  settings.products['custom-test'] = { ...structuredClone(settings.products['pizza-diavola']), name: 'Pizza Vulcano', ingredients: 'Peperoncino e provola' };
  assert.deepEqual(searchMenu(settings, 'vulcano', 'pizza').map((item) => item.id), ['custom-test']);
  assert.equal(searchMenu(settings, 'prodotto inesistente').length, 0);
});
