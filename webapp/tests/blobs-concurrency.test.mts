import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { defaultSettings } from '../lib/catalog.ts';
import type { Order } from '../lib/domain.ts';

let revision=1;
let rows: {id:string;payload:Order;version:number;status:Order['status'];createdAt:string}[]=[];
const store={
  get: async () => JSON.stringify({ ...defaultSettings(), enabledCategories:['kebab'] }),
  getWithMetadata: async () => { const entry={data:structuredClone(rows),etag:String(revision),metadata:{}}; await Promise.resolve(); return entry; },
  set: async (_key:string,value:string,options:{onlyIfMatch?:string;onlyIfNew?:boolean}) => {
    await Promise.resolve();
    if(options.onlyIfMatch!==String(revision)) return {modified:false};
    rows=JSON.parse(value); revision++; return {modified:true,etag:String(revision)};
  },
};
mock.module('@netlify/blobs',{namedExports:{getStore:()=>store}});
const {updateOrder}=await import('../lib/store-blobs.ts');
function seed() { revision=1; rows=['a','b'].map(id=>{ const payload:Order={id,code:id,createdAt:new Date().toISOString(),pickup:new Date(Date.now()+900000).toISOString(),status:'received',version:1,paymentStatus:'unpaid',lines:[],totalCents:100,customerName:'Fixture'}; return{id,payload,version:1,status:'received',createdAt:payload.createdAt}; }); }
test('due ticket simultanei conservano entrambi i cambi anche nello stesso documento Blobs',async()=>{seed(); await Promise.all([updateOrder('fixture','a','preparing',1),updateOrder('fixture','b','preparing',1)]); assert.ok(rows.every(row=>row.status==='preparing'&&row.version===2)); });
test('due modifiche della stessa versione non possono entrambe riuscire',async()=>{seed(); const results=await Promise.allSettled([updateOrder('fixture','a','preparing',1),updateOrder('fixture','a','preparing',1)]); assert.equal(results.filter(r=>r.status==='fulfilled').length,1); assert.equal(rows.find(row=>row.id==='a')?.version,2); });
