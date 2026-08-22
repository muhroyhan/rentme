// §2.1.6 — MVP adapter: Resend / SendGrid free tier, REAL delivery (not a
// mock) — email must actually arrive. TODO(S1 auth: verification/reset
// emails): real adapter behind this interface.
export interface EmailMessage {
  to: string;
  subject: string;
  templateId: string;
  variables: Record<string, unknown>;
}

export interface EmailSender {
  send(message: EmailMessage): Promise<void>;
}
