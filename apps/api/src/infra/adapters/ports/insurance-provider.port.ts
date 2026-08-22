// §2.1.6 — MVP adapter: mock, INCLUDING simulated failure — this is the only
// way to prove the "re-trigger Auto Extend Salvus" button (REQ-CMS-02) in
// the admin dashboard actually works; an always-succeeding mock would hide
// the whole error-handling path. TODO(S8, per §2.2 line on `→ renting`
// transition: port becomes active — `insurance_policies` status currently
// hand-set to 'skipped' by the MVP adapter): real adapter behind this
// interface, with a mock failure mode preserved for tests.
export interface InsurancePolicyRequest {
  orderlineId: string;
  coverageAmount: bigint;
}

export interface InsurancePolicyResult {
  policyId: string;
  status: 'active' | 'skipped' | 'failed';
}

export interface InsuranceProvider {
  issuePolicy(request: InsurancePolicyRequest): Promise<InsurancePolicyResult>;
}
