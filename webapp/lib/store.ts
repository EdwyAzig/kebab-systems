import { useBlobPersistence } from './runtime';
import type { Settings } from './catalog';
import type { CartLine, Order, OrderStatus, PaymentStatus } from './domain';

type StoreModule = typeof import('./store-blobs');

async function backend(): Promise<StoreModule> {
  if (useBlobPersistence()) return import('./store-blobs');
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
  },
): Promise<Order> {
  return (await backend()).createOrder(ownerId, data);
}

export async function updateOrder(
  ownerId: string,
  id: string,
  next: OrderStatus,
  version: number,
  rejectionReason?: string,
) {
  return (await backend()).updateOrder(ownerId, id, next, version, rejectionReason);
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
