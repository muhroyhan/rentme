/**
 * "Exactly one primary" rules shared by `user_addresses` and `user_bank_infos`
 * (REQ-ADDR-01, REQ-FIN-03; §2.2.1).
 *
 * Pure. The database holds the hard guarantee via a partial unique index
 * (`UNIQUE(user_id) WHERE is_primary`) — these functions decide what the
 * application must *do* around it so the write does not simply crash into that
 * index on ordinary user actions.
 *
 * Deliberately generic over both tables: the rule is identical, and writing it
 * twice is how the two surfaces end up disagreeing about whether deleting the
 * last primary is allowed.
 */

export interface PrimaryCandidate {
  id: bigint;
  isPrimary: boolean;
}

/**
 * The first record a user creates is always primary, regardless of what the
 * form asked for. REQ-ADDR-01 makes a primary address a prerequisite for
 * renting, so an account whose only address is non-primary would be stuck in a
 * state the UI offers no way out of.
 */
export function shouldForcePrimary(existing: readonly PrimaryCandidate[], requested: boolean): boolean {
  if (existing.length === 0) return true;
  return requested;
}

/**
 * Which rows must be demoted when `newPrimaryId` becomes primary. Returns ids
 * rather than performing the update, so the caller can do it inside the same
 * transaction as the promotion — demoting and promoting in separate
 * transactions is exactly how a user ends up with zero primaries.
 */
export function idsToDemote(
  existing: readonly PrimaryCandidate[],
  newPrimaryId: bigint | null,
): bigint[] {
  return existing.filter((r) => r.isPrimary && r.id !== newPrimaryId).map((r) => r.id);
}

export type DeleteVerdict =
  | 'ok'
  /** Deleting this row leaves another record to carry primary status. */
  | 'okPromoteNext'
  | 'notFound';

/**
 * Deleting the primary is allowed — addresses.html offers "Hapus" on the
 * primary card with no confirmation, and the toast copy ("Alamat dihapus")
 * promises it simply happens. What must not happen is being left with rows but
 * no primary among them, so the caller promotes the next one.
 */
export function checkDelete(
  existing: readonly PrimaryCandidate[],
  targetId: bigint,
): DeleteVerdict {
  const target = existing.find((r) => r.id === targetId);
  if (!target) return 'notFound';
  const remaining = existing.filter((r) => r.id !== targetId);
  if (target.isPrimary && remaining.length > 0) return 'okPromoteNext';
  return 'ok';
}

/** Which row inherits primary status after `targetId` is deleted. */
export function successorAfterDelete(
  existing: readonly PrimaryCandidate[],
  targetId: bigint,
): bigint | null {
  const successor = existing.find((r) => r.id !== targetId);
  return successor ? successor.id : null;
}
