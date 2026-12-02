import assert from 'node:assert/strict';
import { writeFileSync, readdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { defaultBusinessSettings } from '../lib/business-settings.ts';
const base='http://localhost:5174', owner='local-business-qa-2026-12-01';
async function call(body, expected=200) { const response=await fetch(base+'/api/studio',body?{method:'POST',headers:{'Content-Type':'application/json',Origin:base},body:JSON.stringify(body)}:{}); const result=await response.json(); assert.equal(response.status,expected,JSON.stringify(result)); return result; }
const identity=await (await fetch(base+'/api/business')).json();assert.equal(identity.ownerId,owner,'Ambiente non isolato');
const initial=await call();
for(let order of initial.orders.filter(order=>!['collected','rejected'].includes(order.status))) {
 if(order.status==='preparing') { await call({action:'status',id:order.id,version:order.version,status:'received'}); order=(await call()).orders.find(item=>item.id===order.id); }
 await call({action:'status',id:order.id,version:order.version,status:order.status==='ready'?'collected':'rejected',rejectionReason:'Chiusura comanda sintetica precedente'});
}
const settings=initial.settings;
settings.name='Collaudo ordini telefono';
settings.acceptingOrders=true;settings.preparationMinutes=15;settings.ordersPerSlot=20;settings.scheduledPickupEnabled=true;
settings.business=defaultBusinessSettings(); settings.business.accounts.enabled=false;settings.business.kitchen.batchPreparationEnabled=true;settings.business.packing.enabled=true;
settings.business.schedule.enabled=true;settings.business.schedule.week=Array.from({length:7},()=>[{open:'00:00',close:'23:59'}]);
const ids=[crypto.randomUUID(),crypto.randomUUID()].map(id=>'custom-'+id);
for(const [index,id] of ids.entries()) {
  settings.customProducts.push({id,categoryId:'kebab'});
  settings.products[id]={enabled:true,name:index?'Falafel prova':'Kebap pollo prova',description:'Prodotto sintetico di collaudo',ingredients:'Ingredienti dimostrativi',priceCents:600,photoId:'wrap',allergens:[],mayContain:[],allergensConfirmed:true,optionGroups:[]};
}
await call({action:'settings',settings});assert.equal((await call()).settings.business.kitchen.batchPreparationEnabled,true);
const orders=[];
for(let i=0;i<15;i++) {
 const lines=[{productId:ids[i===10?1:0],quantity:i<6&&i%2===0?2:1,selections:{},note:i===9?'Tagliare a meta, tenere separato':i===11?'Senza salsa yogurt, nota sintetica':''}];
 const order=(await call({action:'order',order:{lines,customerName:'Cliente prova '+String(i+1).padStart(2,'0'),customerNote:i===2?'Istruzione sintetica: confezioni separate, controllare la comanda prima del ritiro.':'',pickup:'asap',expectedTotalCents:600*lines[0].quantity,key:crypto.randomUUID()}})).order;
 if(i>=6) await call({action:'status',id:order.id,version:order.version,status:'preparing'});
 if(i>=12) {
  let current=(await call()).orders.find(item=>item.id===order.id);
  await call({action:'packing',id:order.id,version:current.version,checked:[0],accessories:true});
  current=(await call()).orders.find(item=>item.id===order.id);
  await call({action:'status',id:order.id,version:current.version,status:'ready'});
 }
 orders.push(order.id);
}
let current=(await call()).orders.find(item=>item.id===orders[6]);
await call({action:'prep',id:current.id,version:current.version,prepDone:[0]});
await call({action:'prep',id:current.id,version:current.version,prepDone:[0]},409);
current=(await call()).orders.find(item=>item.id===current.id);
await call({action:'status',id:current.id,version:current.version,status:'ready'},409);
await call({action:'prep',id:current.id,version:current.version,prepDone:[]});
const dbRoot=resolve('.sites-runtime/business-qa-state/v3/d1/miniflare-D1DatabaseObject');
assert.ok(dbRoot.includes('business-qa-state'));
const file=readdirSync(dbRoot).find(name=>name.endsWith('.sqlite')&&name!=='metadata.sqlite');
const db=new DatabaseSync(join(dbRoot,file));
for(let i=0;i<orders.length;i++){
 const row=db.prepare('SELECT payload FROM demo_orders WHERE owner_id=? AND id=?').get(owner,orders[i]);
 assert.ok(row);
 const order=JSON.parse(row.payload);
 order.createdAt=new Date(Date.now()-(i<2?6:1)*60000).toISOString();
 if(i===6){order.pickup=new Date(Date.now()-3*60000).toISOString();order.statusAt={...order.statusAt,preparing:new Date(Date.now()-20*60000).toISOString()};}
 if(i===12)order.statusAt={...order.statusAt,ready:new Date(Date.now()-12*60000).toISOString()};
 db.prepare('UPDATE demo_orders SET payload=? WHERE owner_id=? AND id=?').run(JSON.stringify(order),owner,order.id);
}
db.close();
const state=await call();assert.equal(state.orders.filter(order=>orders.includes(order.id)).length,15);
writeFileSync('../.tools/kitchen-fixture.json',JSON.stringify({owner,orders,checks:['Preferenza aggregata persistente','15 ordini creati in ambiente isolato','Aggiornamento preparazione persistente','Versione obsoleta rifiutata','Confezionamento obbligatorio mantenuto'],createdAt:new Date().toISOString()},null,2));
console.log('Collaudo API riuscito: 15 comande sintetiche, 5 controlli; 6 nuovi, 6 in preparazione, 3 pronti.');
