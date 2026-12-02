import { sqliteTable, text, integer, uniqueIndex, index } from 'drizzle-orm/sqlite-core';
export const restaurantSettings = sqliteTable('restaurant_settings', {
  ownerId: text('owner_id').primaryKey(),
  value: text('value').notNull(),
  updatedAt: text('updated_at').notNull(),
});
export const platformRecords = sqliteTable('platform_records', {
  namespace: text('namespace').notNull(),
  id: text('id').primaryKey(),
  ownerId: text('owner_id').notNull(),
  payload: text('payload').notNull(),
  version: integer('version').notNull().default(1),
  updatedAt: text('updated_at').notNull(),
}, table => [index('platform_records_owner_namespace').on(table.ownerId, table.namespace)]);
export const demoOrders = sqliteTable('demo_orders', {
  id: text('id').primaryKey(), ownerId: text('owner_id').notNull(),
  idempotencyKey: text('idempotency_key').notNull(), requestHash: text('request_hash').notNull(),
  payload: text('payload').notNull(), status: text('status').notNull(),
  version: integer('version').notNull().default(1), createdAt: text('created_at').notNull(),
}, (table) => [uniqueIndex('orders_owner_key').on(table.ownerId, table.idempotencyKey)]);
