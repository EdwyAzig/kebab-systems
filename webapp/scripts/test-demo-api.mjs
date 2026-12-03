import assert from 'node:assert/strict';
const base = process.env.DEMO_TEST_ORIGIN ?? 'http://127.0.0.1:5173';
if (!['127.0.0.1','localhost'].includes(new URL(base).hostname)) throw new Error('Collaudare solo un’anteprima locale.');
const checks = [];
function visitor() {
  let cookie = '';
  return async (path, body, expected = 200, origin = base, extraHeaders = {}) => {
    const response = await fetch(base + path, { headers: { Cookie: cookie, ...(body ? {'Content-Type':'application/json',Origin:origin} : {}), ...extraHeaders }, ...(body ? {method:'POST',body:JSON.stringify(body)} : {}) });
    if(response.headers.get('set-cookie'))cookie=response.headers.get('set-cookie').split(';')[0];
    const raw = await response.text(); let value; try { value = JSON.parse(raw); } catch { value = { error: raw.slice(0,200) }; } assert.equal(response.status,expected,JSON.stringify({path,action:body?.action,error:value.error})); if (cookie) assert.equal(raw.includes(cookie.slice(cookie.indexOf('=')+1)),false,'Il cookie opaco non deve comparire nelle risposte'); return value;
  };
}
const a=visitor(), b=visitor();
const first=await a('/api/demo/studio'), second=await b('/api/demo/studio');
assert.notEqual(first.demoWorkspaceId,second.demoWorkspaceId);
assert.equal(first.orders.length,6);assert.equal(second.orders.length,6);
assert.ok(first.orders.every(order=>!second.orders.some(other=>other.id===order.id)));
checks.push('Due visitatori con menù e comande indipendenti');
const settings=structuredClone(first.settings);settings.name='Locale sintetico per il ripristino';
await a('/api/demo/studio',{action:'settings',settings});
await a('/api/demo/business',{action:'profile',name:'Presentatore di prova',consentMarketing:false});
assert.equal((await a('/api/demo/studio')).settings.name,settings.name);
assert.equal((await b('/api/demo/studio')).settings.name,second.settings.name);
checks.push('Modifiche della presentazione isolate');
const order=first.orders.find(o=>o.status==='received');
await b('/api/demo/studio',{action:'status',id:order.id,version:order.version,status:'preparing'},404);
await a('/api/demo/studio',{action:'status',id:order.id,version:order.version,status:'preparing'});
assert.equal((await a('/api/demo/studio')).orders.find(o=>o.id===order.id).status,'preparing');
checks.push('Aggiornamento comanda altrui rifiutato dal server');
await a('/api/demo/session',{action:'reset'},403,'https://unrelated.example.invalid');
assert.equal((await a('/api/demo/studio')).settings.name,settings.name);
await a('/api/demo/session',{action:'reset'});
const reset=await a('/api/demo/studio');
assert.notEqual(reset.demoWorkspaceId,first.demoWorkspaceId);assert.equal(reset.settings.name,first.settings.name);assert.equal(reset.orders.length,6);
await a('/api/demo/studio',{action:'settings',settings},409,base,{'X-Demo-Workspace':first.demoWorkspaceId});
assert.equal((await a('/api/demo/studio')).settings.name,first.settings.name);
assert.equal((await a('/api/demo/business')).profile.name,'Presentatore di prova');
assert.equal((await b('/api/demo/studio')).demoWorkspaceId,second.demoWorkspaceId);
checks.push('Ripristino completo dello spazio A, nome conservato e spazio B invariato; CSRF e scritture da prove precedenti bloccati');
await a('/api/collaboration',{action:'profile',name:'Impersonato',userId:'forged'},401);
assert.equal((await a('/api/collaboration')).authenticated,false);
checks.push('Profilo demo e intestazioni non concedono accesso collaboratore');
for (const token of ['', 'a'.repeat(64)]) {const r=await fetch(base+'/api/demo/qr'+(token?'?invito='+token:''));assert.equal(r.status,200);assert.ok(r.headers.get('content-type').includes('svg'));assert.ok((await r.text()).includes('<svg'));}
assert.equal((await fetch(base+'/api/demo/qr?invito=invalid')).status,400);
checks.push('QR SVG operativo e token non valido rifiutato');
console.log(JSON.stringify({passed:checks.length,checks},null,2));
