import { useBlobPersistence, useSupabasePersistence } from './runtime';
import type { Settings } from './catalog';
import type { CartLine, Order, OrderStatus, PaymentStatus } from './domain';
import { claimBenefits, releaseBenefits } from './order-benefits';

type StoreModule = Omit<typeof import('./store-blobs'), 'readExistingSettings'>;

async function backend(): Promise<StoreModule> {
  if (useBlobPersistence()) return import('./store-blobs');
  if (useSupabasePersistence()) return import('./store-supabase') as unknown as Promise<StoreModule>;
  return import('./store-sql');
}

export async function loadSettings(ownerId: string): Promise<Settings> {
  return (await backend()).loadSettings(ownerId);
}

export async function saveSettings(ownerId: string, value: Settings) {
  return (await backend()).saveSettings(ownerId, value);
}

export async function listOrders(ownerId: string): Promise<Order[]> {
  return (await backend()).listOrders(ownerId);
}

export async function findOrder(ownerId: string, id: string) {
  if (useSupabasePersistence()) return (await import('./store-supabase')).findOrder(ownerId, id);
  return (await listOrders(ownerId)).find(order => order.id === id);
}

export async function createOrder(
  ownerId: string,
  data: {
    lines: CartLine[];
    customerName: string;
    pickup: string;
    expectedTotalCents: number;
    key: string;
    channel?: 'web' | 'counter';
    customerNote?: string;
    customerId?: string;
    accessCustomerId?: string;
    paymentProvider?: Order['paymentProvider'];
    paymentMode?: Order['paymentMode'];
    promotionCode?: string;
    rewardCode?: string;
  },
): Promise<Order> {
  const module = await backend();
  const previous = await module.listOrders(ownerId);
  if (previous.some(order => order.idempotencyKey === data.key)) return module.createOrder(ownerId, data);
  const settings = await module.loadSettings(ownerId);
  await claimBenefits(ownerId, settings, data, previous);
  try { return await module.createOrder(ownerId, data); }
  catch (error) {
    if (!(await module.listOrders(ownerId)).some(order => order.idempotencyKey === data.key)) await releaseBenefits(ownerId, data);
    throw error;
  }
}

export async function updateOrder(
  ownerId: string,
  id: string,
  next: OrderStatus,
  version: number,
  rejectionReason?: string,
  options?: import('./order-transition').TransitionOptions,
) {
  const module = await backend();
  const order = next === 'rejected' ? await findOrder(ownerId, id) : undefined;
  await module.updateOrder(ownerId, id, next, version, rejectionReason, options);
  if (order?.idempotencyKey) await releaseBenefits(ownerId, { lines: [], key: order.idempotencyKey, promotionCode: order.promotionCode, rewardCode: order.rewardCode });
}

export async function updateOrderPickup(ownerId: string, id: string, version: number, pickup: string) {
  return (await backend()).updateOrderPickup(ownerId, id, version, pickup);
}

export async function updatePaymentStatus(
  ownerId: string,
  id: string,
  version: number,
  paymentStatus: PaymentStatus,
) {
  return (await backend()).updatePaymentStatus(ownerId, id, version, paymentStatus);
}

export async function updatePrepDone(ownerId: string, id: string, version: number, prepDone: number[]) {
  return (await backend()).updatePrepDone(ownerId, id, version, prepDone);
}
export async function updatePacking(ownerId: string, id: string, version: number, checked: number[], accessories: boolean) {
  return (await backend()).updatePacking(ownerId, id, version, checked, accessories);
}
