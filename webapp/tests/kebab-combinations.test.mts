import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kebabPreviewShot } from '../lib/kebab-preview.ts';

test('kebab standard usa kebab_2, con patatine dentro passa a kebab_1', () => {
  assert.equal(kebabPreviewShot([
    { group: 'meat', visual: 'chicken' },
    { group: 'vegetables', visual: 'lettuce' },
    { group: 'sauces', visual: 'yogurt' },
  ]), '/food/kebab_2.webp');
  assert.equal(kebabPreviewShot([
    { group: 'meat', visual: 'chicken' },
    { group: 'vegetables', visual: 'lettuce' },
    { group: 'sauces', visual: 'yogurt' },
    { group: 'extras', visual: 'fries-inside' },
  ]), '/food/kebab_1.webp');
});
