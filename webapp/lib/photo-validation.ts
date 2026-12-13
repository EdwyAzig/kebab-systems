export const maxPhotoBytes = 5 * 1024 * 1024;

export function photoContentType(bytes: Uint8Array) {
  if (bytes.length < 20 || bytes.length > maxPhotoBytes) return null;
  const prefix = (...signature: number[]) => signature.every((byte, index) => byte === bytes[index]);
  const ascii = (start: number, end: number) => String.fromCharCode(...bytes.subarray(start, end));
  if (prefix(137, 80, 78, 71, 13, 10, 26, 10) && ascii(12, 16) === 'IHDR') return 'image/png';
  if (prefix(255, 216, 255) && bytes[bytes.length - 2] === 255 && bytes[bytes.length - 1] === 217) return 'image/jpeg';
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP' && ['VP8 ', 'VP8L', 'VP8X'].includes(ascii(12, 16))) return 'image/webp';
  return null;
}
