import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kebabPreviewShot } from '../lib/kebab-preview.ts';

const plain = [
  { group: 'meat', visual: 'chicken' },
  { group: 'vegetables', visual: 'lettuce' },
  { group: 'sauces', visual: 'yogurt' },
];
const withFries = [...plain, { group: 'extras', visual: 'fries-inside' }];

test('arrotolato usa kebab_2, con patatine dentro passa a kebab_1', () => {
  assert.equal(kebabPreviewShot(plain), '/food/kebab_2.webp');
  assert.equal(kebabPreviewShot(plain, 'wrap'), '/food/kebab_2.webp');
  assert.equal(kebabPreviewShot(withFries, 'wrap'), '/food/kebab_1.webp');
  assert.equal(kebabPreviewShot(withFries, 'box'), '/food/kebab_1.webp');
});

test('panino usa sandwich_2, con patatine dentro passa a sandwich_1', () => {
  assert.equal(kebabPreviewShot(plain, 'sandwich'), '/food/sandwich_2.webp');
  assert.equal(kebabPreviewShot(withFries, 'sandwich'), '/food/sandwich_1.webp');
});
