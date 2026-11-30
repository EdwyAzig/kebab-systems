/**
 * Extension points for future customer-order features.
 * Kept as typed stubs so the centro ordini can grow without reshaping Order mid-flight.
 * Not implemented in the current delivery.
 */

export type OrderQrExtension = { kind: 'qr'; orderId: string; payload: string };
export type DigitalReceiptExtension = { kind: 'receipt'; orderId: string; url: string; issuedAt: string };
export type PushSubscriptionExtension = { kind: 'push'; endpoint: string; consentedAt: string };
export type OrderReviewExtension = { kind: 'review'; orderId: string; score: 1 | 2 | 3 | 4 | 5; comment?: string };
export type LoyaltyExtension = { kind: 'loyalty'; pointsEarned: number; balance: number };

export type FutureOrderExtension =
  | OrderQrExtension
  | DigitalReceiptExtension
  | PushSubscriptionExtension
  | OrderReviewExtension
  | LoyaltyExtension;
