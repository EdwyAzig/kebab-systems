import type { OptionGroup, Product } from './catalog.ts';

export type PreviewIngredient = { id: string; name: string; group: string; visual: string };
export function kebabShape(product: Pick<Product, 'categoryId' | 'photoId'>) {
  if (product.categoryId !== 'kebab') return null;
  return product.photoId === 'wrap' ? 'wrap' : product.photoId === 'sandwich' ? 'sandwich' : product.photoId === 'kebab-box' ? 'box' : null;
}
export function previewIngredients(groups: OptionGroup[], selections: Record<string, string[]>): PreviewIngredient[] {
  return groups.filter((group) => group.enabled !== false && group.id !== 'size').flatMap((group) =>
    group.options.filter((option) => option.enabled !== false && selections[group.id]?.includes(option.id))
      .map((option) => ({
        id: `${group.id}-${option.id}`,
        name: option.name,
        group: group.id,
        visual: ['side', 'drink'].includes(group.id) ? option.id : (option.icon ?? option.id),
      })));
}
export function previewScale(groups: OptionGroup[], selections: Record<string, string[]>) {
  const group = groups.find((item) => item.id === 'size');
  const index = group?.options.filter((option) => option.enabled !== false).findIndex((option) => selections.size?.includes(option.id)) ?? -1;
  const count = group?.options.filter((option) => option.enabled !== false).length ?? 0;
  return count > 1 && index >= 0 ? 0.88 + (index / (count - 1)) * 0.24 : 1;
}
export function shapePhoto(shape: 'wrap' | 'sandwich' | 'box') {
  return shape === 'sandwich' ? '/food/sandwich.jpg' : shape === 'box' ? '/food/kebab-plate.jpg' : '/food/wrap.jpg';
}
const friesPhotos: Record<string, string> = {
  'fries-small': '/food/fries-small-box.png',
  'fries-small-box': '/food/fries-small-box.png',
  'fries-small-plastic': '/food/fries-small-plastic.png',
  'fries-medium': '/food/fries-medium-box.png',
  'fries-medium-box': '/food/fries-medium-box.png',
  'fries-medium-plastic': '/food/fries-medium-plastic.png',
  'fries-large': '/food/fries-large-box.png',
  'fries-large-box': '/food/fries-large-box.png',
  'fries-large-plastic': '/food/fries-large-plastic.png',
};
const drinkPhotos: Record<string, string> = {
  'cola-33': '/food/cola-can.png',
  'cola-50': '/food/cola-bottle.png',
  'cola-zero-33': '/food/cola-zero-can.png',
  'cola-zero-50': '/food/cola-zero-bottle.png',
  'fanta-33': '/food/fanta-can.png',
  'fanta-50': '/food/fanta-bottle.png',
  'sprite-33': '/food/sprite-can.png',
  'sprite-50': '/food/sprite-bottle.png',
  'pepsi-33': '/food/pepsi-can.png',
  'pepsi-50': '/food/pepsi-bottle.png',
  'estathe-lemon-33': '/food/estathe-lemon-can.png',
  'estathe-lemon-50': '/food/estathe-lemon-bottle.png',
  'estathe-peach-33': '/food/estathe-peach-can.png',
  'estathe-peach-50': '/food/estathe-peach-bottle.png',
  'orange-juice': '/food/estathe-peach-bottle.png',
  'water': '/food/water.jpg',
  'sparkling-water': '/food/water.jpg',
  'ayran': '/food/ayran.jpg',
  'moretti-33': '/food/moretti-bottle.png',
  'moretti-66': '/food/moretti-bottle.png',
  'heineken-33': '/food/heineken-can.png',
  'heineken-66': '/food/heineken-can.png',
  'peroni-33': '/food/moretti-bottle.png',
  'peroni-66': '/food/moretti-bottle.png',
  'becks-33': '/food/heineken-can.png',
  'corona-33': '/food/moretti-bottle.png',
  'ceres-33': '/food/moretti-bottle.png',
  'tuborg-33': '/food/heineken-can.png',
  'ichnusa-33': '/food/moretti-bottle.png',
  cola: '/food/cola-can.png',
  fanta: '/food/fanta-can.png',
  sprite: '/food/sprite-can.png',
  pepsi: '/food/pepsi-can.png',
  beer: '/food/moretti-bottle.png',
};
export function accompanimentPhoto(visual: string, group: 'side' | 'drink') {
  const key = visual.toLowerCase().replace(/_/g, '-');
  if (group === 'side') return friesPhotos[key] ?? '/food/fries-small-box.png';
  if (drinkPhotos[key]) return drinkPhotos[key];
  if (key.includes('water') || key.includes('acqua')) return '/food/water.jpg';
  if (key.includes('ayran')) return '/food/ayran.jpg';
  if (key.includes('zero')) return key.includes('50') || key.includes('bottle') ? '/food/cola-zero-bottle.png' : '/food/cola-zero-can.png';
  if (key.includes('cola')) return key.includes('50') || key.includes('bottle') ? '/food/cola-bottle.png' : '/food/cola-can.png';
  if (key.includes('fanta')) return key.includes('50') || key.includes('bottle') ? '/food/fanta-bottle.png' : '/food/fanta-can.png';
  if (key.includes('sprite')) return key.includes('50') || key.includes('bottle') ? '/food/sprite-bottle.png' : '/food/sprite-can.png';
  if (key.includes('pepsi')) return key.includes('50') || key.includes('bottle') ? '/food/pepsi-bottle.png' : '/food/pepsi-can.png';
  if (key.includes('peach')) return key.includes('50') || key.includes('bottle') ? '/food/estathe-peach-bottle.png' : '/food/estathe-peach-can.png';
  if (key.includes('estathe') || key.includes('lemon')) return key.includes('50') || key.includes('bottle') ? '/food/estathe-lemon-bottle.png' : '/food/estathe-lemon-can.png';
  if (key.includes('heineken') || key.includes('tuborg') || key.includes('becks')) return '/food/heineken-can.png';
  if (key.includes('moretti') || key.includes('peroni') || key.includes('corona') || key.includes('ceres') || key.includes('ichnusa') || key.includes('beer')) return '/food/moretti-bottle.png';
  return '/food/cola-can.png';
}
export function optionThumb(groupId: string, visual: string) {
  if (groupId === 'side') return accompanimentPhoto(visual, 'side');
  if (groupId === 'drink') return accompanimentPhoto(visual, 'drink');
  return null;
}
export function drinkPack(visual: string) {
  const key = visual.toLowerCase();
  if (key.includes('66') || key.includes('50') || key.includes('bottle') || key.includes('acqua') || key.includes('water') || key.includes('juice') || key.includes('ayran')) return 'is-bottle';
  return 'is-can';
}
export function kebabPreviewShot(ingredients: Array<{ group: string; visual: string }>) {
  const withFriesInside = ingredients.some((item) => item.group === 'extras' && (item.visual === 'fries-inside' || item.visual.includes('fries')));
  return withFriesInside ? '/food/kebab_1.webp' : '/food/kebab_2.webp';
}
