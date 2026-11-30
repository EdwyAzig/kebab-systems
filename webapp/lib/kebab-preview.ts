import type { OptionGroup, Product } from './catalog.ts';

export type PreviewIngredient = { id: string; name: string; group: string; visual: string; photoId?: string };

/** Foto dedicate (falafel, pizza): niente builder kebab, anche se si sceglie arrotolato/panino. */
function usesDedicatedPhoto(photoId: string) {
  return photoId === 'burger' || photoId === 'hot-dog' || photoId === 'pizza'
    || photoId === 'falafel' || photoId.startsWith('falafel-') || photoId.startsWith('pizza-');
}

export function kebabShape(product: Pick<Product, 'categoryId' | 'photoId'>, selections?: Record<string, string[]>): 'wrap' | 'sandwich' | 'box' | null {
  if (product.categoryId !== 'kebab' && product.categoryId !== 'menus') return null;
  if (product.photoId.startsWith('upload-') || product.photoId === 'own-photo') return null;
  if (usesDedicatedPhoto(product.photoId)) return null;
  const bread = selections?.size?.[0];
  if (bread === 'sandwich') return 'sandwich';
  if (bread === 'wrap') return 'wrap';
  if (bread === 'box') return 'box';
  if (product.photoId === 'sandwich' || product.photoId === 'kebab-sandwich' || product.photoId === 'menu-sandwich') return 'sandwich';
  if (product.photoId === 'kebab-box') return 'box';
  if (product.photoId === 'wrap' || product.photoId === 'kebab-wrap' || product.photoId === 'menu-wrap') return 'wrap';
  return null;
}
/** Id foto per bibita in base al formato (lattina 33 / bottiglia 50 / birra 66). */
export function drinkFormatPhotoId(baseId: string, sizeId?: string) {
  if (!sizeId) return baseId;
  if (sizeId === 'bottle-50' || sizeId.endsWith('-50')) {
    const id = `${baseId}-50`;
    return drinkPhotos[id] ? id : baseId;
  }
  if (sizeId === 'bottle-66' || sizeId.endsWith('-66')) {
    const id = `${baseId}-66`;
    return drinkPhotos[id] ? id : baseId;
  }
  if (sizeId === 'can-33' || sizeId === 'bottle-33' || sizeId.endsWith('-33')) {
    const id = `${baseId}-33`;
    return drinkPhotos[id] ? id : baseId;
  }
  return baseId;
}
/** Foto mostrata: falafel con il pane; bibite con lattina o bottiglia. */
export function displayPhotoId(product: Pick<Product, 'photoId'> & { categoryId?: string }, selections?: Record<string, string[]>) {
  if (product.photoId === 'falafel' || product.photoId === 'falafel-wrap' || product.photoId === 'falafel-sandwich') {
    return selections?.size?.[0] === 'sandwich' ? 'falafel-sandwich' : 'falafel-wrap';
  }
  const size = selections?.size?.[0];
  if (size && (product.categoryId === 'drinks' || Boolean(drinkPhotos[product.photoId])) && /^(can|bottle)-/.test(size)) {
    return drinkFormatPhotoId(product.photoId, size);
  }
  return product.photoId;
}
export function previewIngredients(groups: OptionGroup[], selections: Record<string, string[]>): PreviewIngredient[] {
  return groups.filter((group) => group.enabled !== false && group.id !== 'size').flatMap((group) =>
    group.options.filter((option) => option.enabled !== false && selections[group.id]?.includes(option.id))
      .map((option) => ({
        id: `${group.id}-${option.id}`,
        name: option.name,
        group: group.id,
        visual: ['side', 'drink'].includes(group.id) ? option.id : (option.icon ?? option.id),
        ...(option.photoId ? { photoId: option.photoId } : {}),
        ...(option.photoId ? { photoId: option.photoId } : {}),
      })));
}
export function previewScale(groups: OptionGroup[], selections: Record<string, string[]>) {
  const group = groups.find((item) => item.id === 'size');
  const options = group?.options.filter((option) => option.enabled !== false) ?? [];
  if (options.some((option) => option.id === 'wrap' || option.id === 'sandwich')) return 1;
  const index = options.findIndex((option) => selections.size?.includes(option.id));
  const count = options.length;
  return count > 1 && index >= 0 ? 0.88 + (index / (count - 1)) * 0.24 : 1;
}
export function shapePhoto(shape: 'wrap' | 'sandwich' | 'box') {
  return shape === 'sandwich' ? '/food/sandwich_2.webp' : shape === 'box' ? '/food/kebab-plate.webp' : '/food/wrap.webp';
}
const friesPhotos: Record<string, string> = {
  'fries-small': '/food/fries-small-box.webp',
  'fries-small-box': '/food/fries-small-box.webp',
  'fries-small-plastic': '/food/fries-small-plastic.webp',
  'fries-medium': '/food/fries-medium-box.webp',
  'fries-medium-box': '/food/fries-medium-box.webp',
  'fries-medium-plastic': '/food/fries-medium-plastic.webp',
  'fries-large': '/food/fries-large-box.webp',
  'fries-large-box': '/food/fries-large-box.webp',
  'fries-large-plastic': '/food/fries-large-plastic.webp',
};
const drinkPhotos: Record<string, string> = {
  'cola-33': '/food/cola-can.webp',
  'cola-50': '/food/cola-bottle.webp',
  'cola-zero-33': '/food/cola-zero-can.webp',
  'cola-zero-50': '/food/cola-zero-bottle.webp',
  'fanta-33': '/food/fanta-can.webp',
  'fanta-50': '/food/fanta-bottle.webp',
  'sprite-33': '/food/sprite-can.webp',
  'sprite-50': '/food/sprite-bottle.webp',
  'pepsi-33': '/food/pepsi-can.webp',
  'pepsi-50': '/food/pepsi-bottle.webp',
  'estathe-lemon-33': '/food/estathe-lemon-can.webp',
  'estathe-lemon-50': '/food/estathe-lemon-bottle.webp',
  'estathe-peach-33': '/food/estathe-peach-can.webp',
  'estathe-peach-50': '/food/estathe-peach-bottle.webp',
  'orange-juice': '/food/orange-juice.webp',
  'water': '/food/natural-water.webp',
  'natural-water': '/food/natural-water.webp',
  'sparkling-water': '/food/sparkling-water.webp',
  'ayran': '/food/ayran.webp',
  'moretti-33': '/food/moretti-bottle-33cl.webp',
  'moretti-66': '/food/moretti-bottle.webp',
  'heineken-33': '/food/heineken-can.webp',
  'heineken-66': '/food/heineken-can.webp',
  'peroni-33': '/food/peroni-33cl.webp',
  'peroni-66': '/food/peroni-66cl.webp',
  'becks-33': '/food/becks.webp',
  'corona-33': '/food/corona.webp',
  'ceres-33': '/food/moretti-bottle.webp',
  'tuborg-33': '/food/tuborg.webp',
  'ichnusa-33': '/food/ichnusa.webp',
  cola: '/food/cola-can.webp',
  'cola-zero': '/food/cola-zero-can.webp',
  fanta: '/food/fanta-can.webp',
  sprite: '/food/sprite-can.webp',
  pepsi: '/food/pepsi-can.webp',
  'estathe-lemon': '/food/estathe-lemon-can.webp',
  'estathe-peach': '/food/estathe-peach-can.webp',
  moretti: '/food/moretti-bottle-33cl.webp',
  heineken: '/food/heineken-can.webp',
  peroni: '/food/peroni-33cl.webp',
  becks: '/food/becks.webp',
  corona: '/food/corona.webp',
  ceres: '/food/moretti-bottle.webp',
  tuborg: '/food/tuborg.webp',
  ichnusa: '/food/ichnusa.webp',
  beer: '/food/moretti-bottle-33cl.webp',
};
/** Foto di scheda per bevande e patatine già presenti in public/food, anche senza voce in credits. */
export function productPhotoSrc(id: string) {
  if (friesPhotos[id]) return friesPhotos[id];
  if (drinkPhotos[id]) return drinkPhotos[id];
  return null;
}
export function accompanimentPhoto(visual: string, group: 'side' | 'drink') {
  const key = visual.toLowerCase().replace(/_/g, '-');
  if (group === 'side') return friesPhotos[key] ?? '/food/fries-small-box.webp';
  if (drinkPhotos[key]) return drinkPhotos[key];
  if (key.includes('sparkling') || key.includes('frizzante')) return '/food/sparkling-water.webp';
  if (key.includes('water') || key.includes('acqua') || key.includes('natural')) return '/food/natural-water.webp';
  if (key.includes('ayran')) return '/food/ayran.webp';
  if (key.includes('zero')) return key.includes('50') || key.includes('bottle') ? '/food/cola-zero-bottle.webp' : '/food/cola-zero-can.webp';
  if (key.includes('cola')) return key.includes('50') || key.includes('bottle') ? '/food/cola-bottle.webp' : '/food/cola-can.webp';
  if (key.includes('fanta')) return key.includes('50') || key.includes('bottle') ? '/food/fanta-bottle.webp' : '/food/fanta-can.webp';
  if (key.includes('sprite')) return key.includes('50') || key.includes('bottle') ? '/food/sprite-bottle.webp' : '/food/sprite-can.webp';
  if (key.includes('pepsi')) return key.includes('50') || key.includes('bottle') ? '/food/pepsi-bottle.webp' : '/food/pepsi-can.webp';
  if (key.includes('peach')) return key.includes('50') || key.includes('bottle') ? '/food/estathe-peach-bottle.webp' : '/food/estathe-peach-can.webp';
  if (key.includes('estathe') || key.includes('lemon')) return key.includes('50') || key.includes('bottle') ? '/food/estathe-lemon-bottle.webp' : '/food/estathe-lemon-can.webp';
  if (key.includes('heineken')) return '/food/heineken-can.webp';
  if (key.includes('tuborg')) return '/food/tuborg.webp';
  if (key.includes('becks')) return '/food/becks.webp';
  if (key.includes('peroni')) return key.includes('66') ? '/food/peroni-66cl.webp' : '/food/peroni-33cl.webp';
  if (key.includes('corona')) return '/food/corona.webp';
  if (key.includes('ichnusa')) return '/food/ichnusa.webp';
  if (key.includes('moretti') || key.includes('ceres') || key.includes('beer')) {
    return key.includes('66') ? '/food/moretti-bottle.webp' : '/food/moretti-bottle-33cl.webp';
  }
  return '/food/cola-can.webp';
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
export function kebabPreviewShot(ingredients: Array<{ group: string; visual: string }>, shape: 'wrap' | 'sandwich' | 'box' = 'wrap') {
  const withFriesInside = ingredients.some((item) => item.group === 'extras' && (item.visual === 'fries-inside' || item.visual.includes('fries')));
  if (shape === 'sandwich') return withFriesInside ? '/food/sandwich_1.webp' : '/food/sandwich_2.webp';
  return withFriesInside ? '/food/kebab_1.webp' : '/food/kebab_2.webp';
}
