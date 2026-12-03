import { apiUrl } from '../app/api-url';
import credits from '../data/credits.json';
import { productPhotoSrc } from './kebab-preview.ts';
export const photoAssets = credits.assets;
export function photo(id: string) {
  if (/^upload-[a-f0-9-]{36}$/.test(id)) return apiUrl('photos', { id });
  // Bibite e patatine: preferisci le foto a porzione già usate negli accompagnamenti
  // (es. Coca-Cola → cola-can), non la foto generica dei credits.
  const cutout = productPhotoSrc(id);
  if (cutout) return cutout;
  const asset = photoAssets.find((item) => item.id === id);
  return asset ? `/food/${asset.file}` : null;
}
export function photoPosition(id: string) {
  return (photoAssets.find((item) => item.id === id) as { suggestedObjectPosition?: string } | undefined)?.suggestedObjectPosition ?? '50% 50%';
}
const fullFramePhotos = new Set([
  'kebab-wrap', 'kebab-sandwich', 'menu-wrap', 'menu-sandwich', 'orange-juice',
  'baklava', 'sobiyet', 'kunefe', 'kadayif',
  'falafel-wrap', 'falafel-sandwich', 'falafel-plate', 'farinata', 'kebab-plate-grill',
  'fries-small', 'fries-medium', 'fries-large', 'fries-small-box', 'fries-medium-box', 'fries-large-box',
  'fries-small-plastic', 'fries-medium-plastic', 'fries-large-plastic',
  'water', 'natural-water', 'sparkling-water', 'ayran', 'cola', 'cola-zero', 'fanta', 'sprite', 'pepsi', 'estathe-lemon', 'estathe-peach',
  'cola-33', 'cola-50', 'cola-zero-33', 'cola-zero-50', 'fanta-33', 'fanta-50',
  'sprite-33', 'sprite-50', 'pepsi-33', 'pepsi-50', 'estathe-lemon-33', 'estathe-lemon-50',
  'estathe-peach-33', 'estathe-peach-50',
  'moretti', 'heineken', 'peroni', 'becks', 'corona', 'ceres', 'tuborg', 'ichnusa',
  'moretti-33', 'moretti-66', 'heineken-33', 'heineken-66', 'peroni-33', 'peroni-66',
  'becks-33', 'corona-33', 'tuborg-33', 'ichnusa-33',
  'pizza-margherita', 'pizza-marinara', 'pizza-biancaneve', 'pizza-prosciutto',
  'pizza-diavola', 'pizza-napoletana', 'pizza-kebab',
  'pizza-funghi', 'pizza-prosciutto-funghi', 'pizza-capricciosa', 'pizza-four-cheese', 'pizza-four-seasons',
  'pizza-salsiccia', 'pizza-salsiccia-friarielli', 'pizza-wurstel', 'pizza-americana', 'pizza-valdostana',
  'pizza-bismarck', 'pizza-vegetariana', 'pizza-tonno', 'pizza-tuna', 'pizza-tonno-olive',
]);
export function photoShowsFull(id: string) {
  return fullFramePhotos.has(id);
}
export function photoRatio(id: string) {
  const asset = photoAssets.find((item) => item.id === id);
  return asset?.width && asset?.height ? `${asset.width} / ${asset.height}` : '4 / 3';
}
