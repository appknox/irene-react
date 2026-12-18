import { describe, expect, it } from 'vitest';

import { akMT } from '@irene/translations/intl';
import { buildRaspApproval } from '@tests/factories/rasp-approvals';

import {
  isRaspKillSwitch,
  RASP_APPROVALS_NO_FILTER,
  raspApprovalActionName,
  raspApprovalSummary,
  raspFilterApprovals,
  shortenRaspIdent,
} from './utils';

describe('raspApprovalSummary', () => {
  it('names the app and the first rule, with how many more', () => {
    expect(
      raspApprovalSummary({
        appId: 'com.example.wallet',
        document: { rules: { 'device.root': { action: 'WARN' }, 'net.vpn': {} } },
      })
    ).toBe('com.example.wallet · device.root → WARN (+1)');

    expect(raspApprovalSummary({ appId: 'a', document: { rules: { r: {} } } })).toBe('a · r → LOG');
  });

  it('falls back to the app, then to the start of the payload', () => {
    expect(raspApprovalSummary({ appId: 'com.example.wallet', version: 3 })).toBe(
      'com.example.wallet'
    );

    expect(raspApprovalSummary({ installId: 'inst_1' })).toBe('{"installId":"inst_1"}');
  });
});

describe('raspApprovalActionName', () => {
  it('names a known action and keeps an unknown one as spelled', () => {
    expect(raspApprovalActionName('policy.rollback')).toBe(akMT('rasp.approvals.actions.rollback'));
    expect(raspApprovalActionName('tenant.delete')).toBe('tenant.delete');
  });
});

describe('isRaspKillSwitch', () => {
  it('takes both kill switch actions', () => {
    expect(isRaspKillSwitch('kill_switch.unblock')).toBe(true);
    expect(isRaspKillSwitch('policy.publish')).toBe(false);
  });
});

describe('shortenRaspIdent', () => {
  it('keeps twelve characters of a long identifier', () => {
    expect(shortenRaspIdent('gateway:0123456789')).toBe('gateway:0123…');
    expect(shortenRaspIdent('short')).toBe('short');
  });
});

describe('raspFilterApprovals', () => {
  it('passes every request through the empty filter, and one without an app through no app filter', () => {
    const rows = [buildRaspApproval(), buildRaspApproval({ payload: {} })];

    expect(raspFilterApprovals(rows, RASP_APPROVALS_NO_FILTER)).toEqual(rows);

    expect(raspFilterApprovals(rows, { ...RASP_APPROVALS_NO_FILTER, app: '!none!' })).toHaveLength(
      0
    );
  });
});
