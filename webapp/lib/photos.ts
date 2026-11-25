import credits from '../data/credits.json';
export const photoAssets = credits.assets;
export function photo(id: string) {
  if (/^upload-[a-f0-9-]{36}$/.test(id)) return `/api/photos?id=${encodeURIComponent(id)}`;
  const asset = photoAssets.find((item) => item.id === id);
  return asset ? `/food/${asset.file}` : null;
}
export function photoPosition(id: string) {
  return (photoAssets.find((item) => item.id === id) as { suggestedObjectPosition?: string } | undefined)?.suggestedObjectPosition ?? '50% 50%';
}
