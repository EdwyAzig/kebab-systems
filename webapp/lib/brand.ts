/** Nome commerciale provvisorio della piattaforma, usato negli inviti. */
export const platformBrand = 'Invita un locale';

export function accessibleAccent(hex: string) {
  const valid = /^#[\da-f]{6}$/i.test(hex) ? hex : '#c9490a';
  let channels = [1, 3, 5].map(i => parseInt(valid.slice(i, i + 2), 16));
  for (let i = 0; i < 20; i++) {
    const linear = channels.map(v => { const s = v / 255; return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4; });
    const luminance = .2126 * linear[0] + .7152 * linear[1] + .0722 * linear[2];
    if (1.05 / (luminance + .05) >= 4.5) break;
    channels = channels.map(v => Math.round(v * .85));
  }
  return '#' + channels.map(v => v.toString(16).padStart(2, '0')).join('');
}
