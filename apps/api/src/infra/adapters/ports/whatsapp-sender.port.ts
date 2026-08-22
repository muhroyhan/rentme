// §2.1.6 — MVP adapter: mock, but recorded and surfaced in `panduan` (C10) —
// not silently dropped. TODO(order-lifecycle notification sprints, post-S1):
// mock adapter that logs sends; a real WA Business API integration is
// explicitly out of MVP scope per §2.1.6.
export interface WhatsAppMessage {
  toPhoneNumber: string;
  templateId: string;
  variables: Record<string, unknown>;
}

export interface WhatsAppSender {
  send(message: WhatsAppMessage): Promise<void>;
}
