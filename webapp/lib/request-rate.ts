import { createHash } from 'node:crypto';
import { isIP } from 'node:net';
import { BusinessError } from './business-settings';

type Bucket = { count: number; expires: number };
const buckets = new Map<string, Bucket>();
let sweepAt = 0;

export function connectionKey(request: Request) {
  const address = request.headers.get('x-nf-client-connection-ip') ?? '';
  return process.env.NETLIFY && isIP(address) ? address : 'unavailable';
}

export function checkRate(group: string, subject: string, limit: number, windowMs: number, now = Date.now()) {
  if (now >= sweepAt || buckets.size >= 16_384) {
    for (const [key, bucket] of buckets) if (bucket.expires <= now) buckets.delete(key);
    sweepAt = now + 60_000;
  }
  const key = createHash('sha256').update(`${group}\0${subject}`).digest('base64url');
  const bucket = buckets.get(key);
  if (bucket && now < bucket.expires) {
    if (bucket.count >= limit) throw new BusinessError('Troppe richieste. Attendi prima di riprovare.', 429);
    bucket.count++;
  } else {
    if (buckets.size >= 16_384) throw new BusinessError('Servizio occupato. Riprova tra poco.', 429);
    buckets.set(key, { count: 1, expires: now + windowMs });
  }
}
