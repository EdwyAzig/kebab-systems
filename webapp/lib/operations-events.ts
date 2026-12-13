export type OperationsEvent = 'checkout_failed' | 'ticket_sync_failed' | 'ticket_save_failed' | 'webhook_retry' | 'csp_violation';

export function reportOperations(event: OperationsEvent, status: number, durationMs?: number) {
  console.warn(JSON.stringify({ component: 'rebites', event, status, ...(durationMs === undefined ? {} : { durationMs: Math.round(durationMs) }) }));
}
