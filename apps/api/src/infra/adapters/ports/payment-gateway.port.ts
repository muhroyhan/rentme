// §2.1.6 — MVP adapter: Xendit, sandbox mode (REQ-INT-14: show every
// available payment method). TODO(S6/S7 checkout+payment sprints): real
// Xendit adapter behind this interface; webhook handler must be idempotent
// (§2.2, untrusted/duplicated/late webhooks).
export interface ChargeRequest {
  orderlineId: string;
  amount: bigint;
  currency: 'IDR';
  idempotencyKey: string;
}

export interface ChargeResult {
  externalId: string;
  status: 'pending' | 'succeeded' | 'failed';
}

export interface PaymentGateway {
  charge(request: ChargeRequest): Promise<ChargeResult>;
  refund(externalId: string, amount: bigint): Promise<void>;
}
