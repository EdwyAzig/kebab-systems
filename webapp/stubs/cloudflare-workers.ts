/** Stub used by Next.js/Netlify builds so `cloudflare:workers` resolves. */
export const env: {
  DB?: unknown;
  BUCKET?: {
    get: (key: string) => Promise<{ body: ReadableStream; httpMetadata?: { contentType?: string } } | null>;
    put: (key: string, data: Uint8Array, options?: { httpMetadata?: { contentType?: string } }) => Promise<void>;
  };
} = {};
