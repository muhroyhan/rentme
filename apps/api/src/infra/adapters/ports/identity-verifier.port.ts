// §2.1.6 — MVP adapter: mock (stands in for Dukcapil). TODO(S6 vendor
// verification / KYC sprint): mock adapter behind this interface, including
// a simulated-failure mode (per the same rule as InsuranceProvider above).
export interface IdentityVerificationRequest {
  fullName: string;
  nationalId: string;
}

export interface IdentityVerificationResult {
  verified: boolean;
  reason?: string;
}

export interface IdentityVerifier {
  verify(request: IdentityVerificationRequest): Promise<IdentityVerificationResult>;
}
