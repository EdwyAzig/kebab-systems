import {test} from 'node:test';
import assert from 'node:assert/strict';
import type {Order} from '../lib/domain.ts';
import {mergeConfirmedOrder,selectTrackingOrder} from '../lib/customer-order-state.ts';

function order(id:string,createdAt:string,status:Order['status']='received',version=1):Order {
  return {id,createdAt,status,version,code:id,paymentStatus:'unpaid',totalCents:500,lines:[],customerName:'Cliente di prova',pickup:'2026-12-04T12:15:00Z'};
}
const older=order('007','2026-12-04T11:00:00Z'),newer=order('009','2026-12-04T12:00:00Z');

test('il banner mostra 009 anche quando 007 arriva per primo nell’elenco',()=>{
  const snapshot=[older,newer];
  assert.equal(selectTrackingOrder(snapshot,null)?.id,'009');
  assert.deepEqual(snapshot,[older,newer]);
});
test('l’ultima conferma mantiene la priorità anche con orologi o timestamp uguali',()=>{
  const confirmed={...newer,createdAt:older.createdAt};
  assert.equal(selectTrackingOrder([older,confirmed],confirmed.id)?.id,'009');
});
test('ritirati e rifiutati non diventano ordini in corso',()=>{
  assert.equal(selectTrackingOrder([older,{...newer,status:'collected'}],newer.id)?.id,'007');
  assert.equal(selectTrackingOrder([{...older,status:'rejected'},{...newer,status:'collected'}],null),undefined);
});
test('una lettura precedente al checkout non cancella la conferma 009',()=>{
  const result=mergeConfirmedOrder([older],newer);
  assert.equal(result.find(order=>order.id==='009'),newer);
  assert.equal(selectTrackingOrder(result,newer.id)?.id,'009');
});
test('il pronto ricevuto dalla cucina aggiorna la conferma e non regredisce con una lettura vecchia',()=>{
  const ready={...newer,status:'ready' as const,version:3};
  const synchronized=mergeConfirmedOrder([older,ready],newer);
  assert.equal(synchronized[0],ready);
  assert.equal(mergeConfirmedOrder([newer,older],synchronized[0])[0].status,'ready');
  assert.equal(synchronized.filter(order=>order.id==='009').length,1);
});
test('il rinnovo della demo non conserva conferme dello spazio precedente',()=>{
  const newWorkspace=[order('new-workspace','2026-12-04T12:10:00Z')];
  const result=mergeConfirmedOrder(newWorkspace,null);
  assert.equal(result,newWorkspace);
  assert.equal(selectTrackingOrder(result,null)?.id,'new-workspace');
});
