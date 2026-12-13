import { BusinessError } from './business-settings';
import type { Order } from './domain';
import { readRecord, writeRecord } from './platform-store';

type AgeVerification = { verifiedAt: string; verifiedBy: string };
const namespace = 'customer-age';

function verification(ownerId: string, customerId: string) {
  return readRecord<AgeVerification>(namespace, `${ownerId}:${customerId}`, ownerId);
}

export async function verifyAdultCustomer(ownerId: string, order: Order, staffId: string) {
  if (!order.requiresAdultAccount || !order.accessCustomerId || order.status === 'rejected' || order.status === 'collected') {
    throw new BusinessError('La verifica richiede un ordine con birra associato a un account cliente.', 409);
  }
  const customerId = order.accessCustomerId;
  const previous = await verification(ownerId, customerId);
  if (previous) return previous.value.verifiedAt;
  const verifiedAt = new Date().toISOString();
  try {
    await writeRecord<AgeVerification>(namespace, `${ownerId}:${customerId}`, ownerId, { verifiedAt, verifiedBy: staffId });
    return verifiedAt;
  } catch (error) {
    if (!(error instanceof BusinessError) || error.status !== 409) throw error;
    const saved = await verification(ownerId, customerId);
    if (!saved) throw error;
    return saved.value.verifiedAt;
  }
}

export async function requireAdultCustomer(ownerId: string, order: Order) {
  if (!order.requiresAdultAccount) return;
  if (!order.accessCustomerId || !(await verification(ownerId, order.accessCustomerId))) {
    throw new BusinessError('Il personale deve confermare la maggiore età dopo aver visto il documento.', 409);
  }
}

export async function withCustomerAge(ownerId: string, orders: Order[]) {
  const records = new Map<string, ReturnType<typeof verification>>();
  return Promise.all(orders.map(async order => {
    const id = order.accessCustomerId;
    if (!order.requiresAdultAccount || !id || order.status === 'rejected' || order.status === 'collected') return order;
    const record = records.get(id) ?? verification(ownerId, id);
    records.set(id, record);
    return { ...order, customerAgeVerifiedAt: (await record)?.value.verifiedAt };
  }));
}
