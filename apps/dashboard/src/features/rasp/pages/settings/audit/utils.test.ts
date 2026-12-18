import { describe, expect, it } from 'vitest';

import { buildRaspAuditRow } from '@tests/factories/rasp-settings';

import {
  approvalStatus,
  auditActionStatus,
  auditFilterOptions,
  filterAuditEntries,
  NO_AUDIT_FILTERS,
} from './utils';

describe('approvalStatus', () => {
  it.each([
    ['approved', 'ok'],
    ['pending', 'warned'],
    ['refused', 'blocked'],
    ['expired', 'off'],
  ])('reads %s as %s', (state, status) => {
    expect(approvalStatus(state)).toBe(status);
  });
});

describe('auditActionStatus', () => {
  it('reads a refusal, or any entry with a reason, as blocked', () => {
    expect(auditActionStatus({ action: 'wrap.refused' })).toBe('blocked');

    expect(auditActionStatus({ action: 'licence.revoked', reason: 'account closed' })).toBe(
      'blocked'
    );
  });

  it('reads an acceptance as ok, and anything else as neutral', () => {
    expect(auditActionStatus({ action: 'enrolment.accepted' })).toBe('ok');
    expect(auditActionStatus({ action: 'policy.published' })).toBeNull();
  });
});

describe('auditFilterOptions', () => {
  it('offers each action and entity type once, sorted', () => {
    const entries = [
      buildRaspAuditRow({ action: 'policy.published', entityType: 'policy' }),
      buildRaspAuditRow({ action: 'approval.approved', entityType: 'approval' }),
      buildRaspAuditRow({ action: 'policy.published', entityType: undefined }),
    ];

    expect(auditFilterOptions(entries)).toEqual({
      actions: ['approval.approved', 'policy.published'],
      entities: ['approval', 'policy'],
    });
  });
});

describe('filterAuditEntries', () => {
  const early = buildRaspAuditRow({
    at: '2026-11-19T16:20:44Z',
    actorKind: 'service',
    action: 'wrap.refused',
    entityType: 'app',
  });

  const late = buildRaspAuditRow({
    at: '2026-12-10T14:02:11Z',
    actorKind: 'user',
    action: 'policy.published',
    entityType: 'policy',
  });

  it('keeps every entry without a filter', () => {
    expect(filterAuditEntries([early, late], NO_AUDIT_FILTERS)).toEqual([early, late]);
  });

  it('narrows by the actor id or kind', () => {
    expect(filterAuditEntries([early, late], { ...NO_AUDIT_FILTERS, actor: 'SERVICE' })).toEqual([
      early,
    ]);

    expect(
      filterAuditEntries([early, late], { ...NO_AUDIT_FILTERS, actor: late.actorId ?? '' })
    ).toEqual([late]);
  });

  it('narrows by action and by entity type', () => {
    expect(
      filterAuditEntries([early, late], { ...NO_AUDIT_FILTERS, action: 'wrap.refused' })
    ).toEqual([early]);

    expect(filterAuditEntries([early, late], { ...NO_AUDIT_FILTERS, entity: 'policy' })).toEqual([
      late,
    ]);
  });

  it('narrows by day, both bounds included', () => {
    expect(filterAuditEntries([early, late], { ...NO_AUDIT_FILTERS, from: '2026-12-10' })).toEqual([
      late,
    ]);

    expect(filterAuditEntries([early, late], { ...NO_AUDIT_FILTERS, to: '2026-11-19' })).toEqual([
      early,
    ]);
  });
});
