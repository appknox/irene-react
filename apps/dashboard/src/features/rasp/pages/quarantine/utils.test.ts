import { describe, expect, it } from 'vitest';

import { akMT } from '@irene/translations/intl';

import {
  countRaspHeldReports,
  describeRaspRefusal,
  raspQuarantineReasons,
  raspQuarantineTotal,
} from './utils';

describe('raspQuarantineReasons', () => {
  it('reads byReason first, largest count first', () => {
    expect(
      raspQuarantineReasons({
        byReason: { install_unknown: 1, cert_mismatch: 4 },
        counts: { x: 9 },
      })
    ).toEqual([
      ['cert_mismatch', 4],
      ['install_unknown', 1],
    ]);
  });

  it('skips a member that is not a map of counts', () => {
    expect(raspQuarantineReasons({ reasons: 'none', counts: { cert_mismatch: 2 } })).toEqual([
      ['cert_mismatch', 2],
    ]);
  });

  it('reads no reasons before the summary answers', () => {
    expect(raspQuarantineReasons()).toEqual([]);
  });
});

describe('raspQuarantineTotal', () => {
  it("takes the summary's own total when it states one", () => {
    expect(raspQuarantineTotal({ total: 14, counts: { cert_mismatch: 2 } })).toBe(14);
  });

  it('sums the reasons when it does not', () => {
    expect(raspQuarantineTotal({ counts: { cert_mismatch: 2, install_unknown: 3 } })).toBe(5);
  });
});

describe('describeRaspRefusal', () => {
  it('describes a reason rasp-api names', () => {
    expect(describeRaspRefusal('tenant_suspended')).toBe(
      akMT('rasp.installs.quarantine.reasons.tenant_suspended')
    );
  });

  it('reads any other reason as its code', () => {
    expect(describeRaspRefusal('debug_build')).toBe('debug_build');
  });
});

describe('countRaspHeldReports', () => {
  it('counts the reports of a batch body', () => {
    expect(countRaspHeldReports({ body: '[{},{},{}]' })).toBe(3);
  });

  it.each([
    ['a JSON body that is not a batch', { body: '{}' }],
    ['a body that is not JSON', { body: 'not json' }],
    ['a payload without a body', { headers: {} }],
    ['no payload', undefined],
  ])('counts one report for %s', (_, payload) => {
    expect(countRaspHeldReports(payload)).toBe(1);
  });
});
