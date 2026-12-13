import type { Option, Product } from './catalog.ts';

const beerId = /^(?:moretti|heineken|peroni|becks|corona|ceres|tuborg|ichnusa)(?:-|$)/i;
const beerName = /\b(?:birr[ae]|beers?|lager|pils(?:ner)?|ipa|weissbier)\b/i;
const alcoholFree = /\banalcolic[aeo]\b|\balcohol[ -]free\b|\b0[.,]0\s*%/i;

export function isBeerProduct(product: Pick<Product, 'id' | 'name' | 'categoryId'>) {
  return product.categoryId === 'drinks' && !alcoholFree.test(product.name)
    && (beerId.test(product.id) || beerName.test(product.name));
}

export function isBeerOption(option: Option, isDrinkGroup: boolean) {
  return !alcoholFree.test(option.name) && (option.icon === 'beer'
    || (isDrinkGroup && (beerId.test(option.id) || beerName.test(option.name))));
}
