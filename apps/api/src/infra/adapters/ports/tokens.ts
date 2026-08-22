// Nest DI injection tokens for the 8 ports (§2.1.6). Real adapters are bound
// to these tokens in later sprints; application services depend only on the
// port interface, never on a concrete vendor SDK (keeps domain/ pure and
// makes adapters swappable — mock in tests/dev, real vendor in prod).
export const PAYMENT_GATEWAY = Symbol('PAYMENT_GATEWAY');
export const EMAIL_SENDER = Symbol('EMAIL_SENDER');
export const WHATSAPP_SENDER = Symbol('WHATSAPP_SENDER');
export const OTP_PROVIDER = Symbol('OTP_PROVIDER');
export const COURIER_SERVICE = Symbol('COURIER_SERVICE');
export const INSURANCE_PROVIDER = Symbol('INSURANCE_PROVIDER');
export const IDENTITY_VERIFIER = Symbol('IDENTITY_VERIFIER');
export const OBJECT_STORAGE = Symbol('OBJECT_STORAGE');
