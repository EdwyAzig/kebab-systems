import { validVenueSlug } from './venue-registry';

export const defaultTenantDomain = 'bites.reflaxel.com';
function safeDomain(value: string) {
  const domain=value.trim().toLowerCase();
  if (!/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(domain)) throw new Error('Dominio dei locali non valido.');
  return domain;
}
/** Host is a routing hint. Authorization still uses the verified user and venue registry. */
export function tenantSlugFromHost(host: string | null, domain=defaultTenantDomain) {
  if (!host || /[\s/@,\\?#]/.test(host)) return null;
  const hostname=host.toLowerCase().replace(/:\d+$/, '').replace(/\.$/, '');
  const suffix='.'+safeDomain(domain);
  if (!hostname.endsWith(suffix)) return null;
  const slug=hostname.slice(0,-suffix.length);
  return validVenueSlug(slug) && slug!=='www' ? slug : null;
}
export function publicVenueLinks(slug: string, origin: string, domain?: string) {
  if (!validVenueSlug(slug) || slug==='www') throw new Error('Indirizzo del locale non valido.');
  const url=new URL(origin);
  if (!['https:','http:'].includes(url.protocol) || url.username || url.password) throw new Error('Origine non valida.');
  const base=domain?`https://${slug}.${safeDomain(domain)}`:url.origin;
  return {menu:domain?`${base}/`:`${base}/locale/${slug}`,management:`${base}/gestione`};
}
