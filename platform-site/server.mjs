import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const port = Number(process.env.PLATFORM_PORT || 5175);
const backend = new URL(process.env.PLATFORM_API_ORIGIN || 'http://127.0.0.1:5173');
if (!['127.0.0.1', 'localhost'].includes(backend.hostname) || backend.protocol !== 'http:') throw new Error('Il server di anteprima richiede un backend HTTP locale.');
const root = path.dirname(fileURLToPath(import.meta.url));
const files = { '/': ['index.html', 'text/html; charset=utf-8'], '/styles.css': ['styles.css', 'text/css; charset=utf-8'], '/app.js': ['app.js', 'text/javascript; charset=utf-8'] };
const server = http.createServer(async (request, response) => {
  response.setHeader('Referrer-Policy', 'no-referrer'); response.setHeader('X-Content-Type-Options', 'nosniff'); response.setHeader('Cache-Control', 'no-store');
  response.setHeader('Content-Security-Policy', "default-src 'self'; style-src 'self'; script-src 'self'; connect-src 'self'; img-src 'self' data:; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
  const host = request.headers.host;
  if (![`127.0.0.1:${port}`, `localhost:${port}`].includes(host)) { response.writeHead(403); response.end(); return; }
  const url = new URL(request.url, `http://${host}`);
  try {
    if (url.pathname === '/api/platform') {
      if (!['GET', 'POST'].includes(request.method)) { response.writeHead(405, { Allow: 'GET, POST' }); response.end(); return; }
      if (request.headers.origin && request.headers.origin !== url.origin) { response.writeHead(403); response.end(); return; }
      const chunks = []; let size = 0;
      for await (const chunk of request) { size += chunk.length; if (size > 12000) { response.writeHead(413); response.end(); return; } chunks.push(chunk); }
      // Solo anteprima locale: usa l'identità di prova del plugin Sites, mai credenziali reali.
      const result = await fetch(new URL('/api/demo/platform' + url.search, backend), { method: request.method, headers: { 'Content-Type': 'application/json', Origin: backend.origin, Cookie: '__sites_local_auth=1' }, ...(request.method === 'POST' ? { body: Buffer.concat(chunks) } : {}), signal: AbortSignal.timeout(20000), redirect: 'error' });
      response.writeHead(result.status, { 'Content-Type': 'application/json; charset=utf-8' }); response.end(await result.text()); return;
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') { response.writeHead(405); response.end(); return; }
    if (url.pathname === '/config.json') { response.writeHead(200, { 'Content-Type': 'application/json' }); response.end(JSON.stringify({ demoUrl: backend.origin + '/demo', managementUrl: backend.origin + '/gestione' })); return; }
    const file = files[url.pathname];
    if (!file) { response.writeHead(404); response.end('Pagina non trovata'); return; }
    response.writeHead(200, { 'Content-Type': file[1] }); response.end(request.method === 'HEAD' ? undefined : await readFile(path.join(root, file[0])));
  } catch { response.writeHead(503, { 'Content-Type': 'application/json' }); response.end(JSON.stringify({ error: 'Il gestionale non è raggiungibile. Avvialo e riprova.' })); }
});
server.listen(port, '127.0.0.1', () => console.log(`Presentazione commerciale: http://127.0.0.1:${port}`));
