import {
  checkDelete,
  idsToDemote,
  shouldForcePrimary,
  successorAfterDelete,
  type PrimaryCandidate,
} from './primary-record-policy';

const row = (id: number, isPrimary = false): PrimaryCandidate => ({ id: BigInt(id), isPrimary });

describe('shouldForcePrimary (REQ-ADDR-01)', () => {
  it('forces the first record to be primary even when the form did not ask', () => {
    expect(shouldForcePrimary([], false)).toBe(true);
  });

  it('honours the request once other records exist', () => {
    expect(shouldForcePrimary([row(1, true)], false)).toBe(false);
    expect(shouldForcePrimary([row(1, true)], true)).toBe(true);
  });
});

describe('idsToDemote', () => {
  it('demotes the incumbent primary when a different row is promoted', () => {
    expect(idsToDemote([row(1, true), row(2)], BigInt(2))).toEqual([BigInt(1)]);
  });

  it('leaves the incumbent alone when it is itself the new primary', () => {
    expect(idsToDemote([row(1, true), row(2)], BigInt(1))).toEqual([]);
  });

  it('demotes every primary when none is being promoted', () => {
    expect(idsToDemote([row(1, true), row(2, true), row(3)], null)).toEqual([
      BigInt(1),
      BigInt(2),
    ]);
  });

  it('returns nothing when no row is primary', () => {
    expect(idsToDemote([row(1), row(2)], BigInt(1))).toEqual([]);
  });
});

describe('checkDelete / successorAfterDelete', () => {
  it('reports notFound for an id the user does not own a row for', () => {
    expect(checkDelete([row(1, true)], BigInt(99))).toBe('notFound');
  });

  it('allows deleting the only record, primary or not', () => {
    expect(checkDelete([row(1, true)], BigInt(1))).toBe('ok');
    expect(successorAfterDelete([row(1, true)], BigInt(1))).toBeNull();
  });

  it('allows deleting a non-primary record without promoting anything', () => {
    expect(checkDelete([row(1, true), row(2)], BigInt(2))).toBe('ok');
  });

  it('promotes the next record when the primary is deleted (never zero primaries)', () => {
    expect(checkDelete([row(1, true), row(2), row(3)], BigInt(1))).toBe('okPromoteNext');
    expect(successorAfterDelete([row(1, true), row(2), row(3)], BigInt(1))).toEqual(BigInt(2));
  });
});
