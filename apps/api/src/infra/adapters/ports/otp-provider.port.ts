// §2.1.6 — MVP adapter: stub — the code is shown directly in the demo UI
// instead of actually being sent via SMS. TODO(S1 auth: phone verification):
// stub adapter behind this interface.
export interface OtpProvider {
  generate(phoneNumber: string): Promise<{ code: string; expiresAt: Date }>;
  verify(phoneNumber: string, code: string): Promise<boolean>;
}
