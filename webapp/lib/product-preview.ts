import type { Product } from './catalog.ts';
import { displayPhotoId, kebabShape, previewIngredients, previewScale } from './kebab-preview.ts';

/** One composition for catalog cards, configuration and cart, driven by the saved recipe. */
export function productPreview(product: Product, selections: Record<string, string[]>) {
  const ingredients = previewIngredients(product.optionGroups, selections);
  return {
    photoId: displayPhotoId(product, selections),
    shape: kebabShape(product, selections),
    scale: previewScale(product.optionGroups, selections),
    sides: ingredients.filter((item) => item.group === 'side'),
    drinks: ingredients.filter((item) => item.group === 'drink'),
    extras: ingredients.filter((item) => item.group === 'extras'),
    isPizza: product.categoryId === 'pizza' || product.photoId.startsWith('pizza-') || product.photoId === 'pizza',
  };
}
