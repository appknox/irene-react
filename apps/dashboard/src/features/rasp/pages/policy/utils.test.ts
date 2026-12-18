import { describe, expect, it } from 'vitest';

import { akMT } from '@irene/translations/intl';
import { buildRaspProfile } from '@tests/factories';
import { buildRaspLocaleTable, buildRaspMessageEntry } from '@tests/factories/rasp-policy';

import {
  isRaspMessageValid,
  isRaspMonitorBaseline,
  RASP_DEFAULT_DRAFT,
  raspBandAction,
  raspCategoryName,
  raspComposedRisk,
  raspDraftCount,
  raspDraftRules,
  raspLiveAction,
  raspMessageKeyRows,
  raspMissingCells,
  raspReactionCounts,
  raspReferencedMessageKeys,
  raspRolloutPercent,
} from './utils';

describe('raspLiveAction', () => {
  it('takes the rule’s action, else the default action, else LOG', () => {
    const document = { defaultAction: 'WARN', rules: { 'device.root': { action: 'TERMINATE' } } };

    expect(raspLiveAction(document, 'device.root')).toBe('TERMINATE');
    expect(raspLiveAction(document, 'net.vpn')).toBe('WARN');
    expect(raspLiveAction({ rules: { 'net.vpn': { action: 'BLOCK' } } }, 'net.vpn')).toBe('LOG');
    expect(raspLiveAction(null, 'net.vpn')).toBe('LOG');
  });
});

describe('raspReactionCounts', () => {
  it('counts every action, zero included', () => {
    const document = { rules: { a: { action: 'RESTRICT' } } };

    expect(raspReactionCounts(document, ['a', 'b', 'c'])).toEqual({
      LOG: 2,
      WARN: 0,
      RESTRICT: 1,
      TERMINATE: 0,
    });
  });
});

describe('raspDraftRules', () => {
  it('sends a scope, agreement and key only when set, and counts only reacting rules', () => {
    const drafts = {
      a: RASP_DEFAULT_DRAFT,
      b: { action: 'WARN' as const, scope: 'Payment', agreement: true, messageKey: 'k.one' },
    };

    expect(raspDraftRules(drafts)).toEqual({
      a: { action: 'LOG' },
      b: { action: 'WARN', screenScope: ['Payment'], requiresAgreement: true, messageKey: 'k.one' },
    });

    expect(raspDraftCount(drafts)).toBe(1);
  });
});

describe('raspComposedRisk', () => {
  it('reads none, unreadable and a section', () => {
    expect(raspComposedRisk(undefined)).toEqual({ kind: 'none' });
    expect(raspComposedRisk({ riskComposition: [] })).toEqual({ kind: 'unreadable' });

    expect(
      raspComposedRisk({ riskComposition: { version: 1, freshnessMillis: 1, families: [] } })
    ).toEqual({ kind: 'unreadable' });

    const section = { version: 1, freshnessMillis: 1, families: {} };

    expect(raspComposedRisk({ riskComposition: section })).toEqual({ kind: 'section', section });
  });
});

describe('raspBandAction', () => {
  const section = { version: 1, freshnessMillis: 1, families: {}, restrictAction: 'WARN' as const };

  it('answers the carried action, the runtime default, or none for monitor', () => {
    expect(raspBandAction(section, 'restrictAction')).toBe('WARN');
    expect(raspBandAction(section, 'blockAction')).toBe('TERMINATE');
    expect(raspBandAction(section, null)).toBeNull();
  });
});

describe('the message table', () => {
  it('collects the keys a policy names across rules, tool rules and operations', () => {
    expect(
      raspReferencedMessageKeys({
        rules: { a: { messageKey: 'z.key' }, b: { messageKey: '' }, c: 'odd' },
        operations: { d: { messageKey: 'a.key' } },
        toolRules: { e: { messageKey: 'z.key' } },
      })
    ).toEqual(['a.key', 'z.key']);
  });

  it('counts the referenced keys each locale lacks', () => {
    const table = buildRaspLocaleTable({ locales: { en: { a: 'A' }, de: {} } });

    expect(raspMissingCells(table, ['a', 'b'])).toEqual({ en: 1, de: 2 });
  });

  it('groups texts by key, sorted', () => {
    const second = buildRaspMessageEntry({ key: 'b.key' });
    const first = buildRaspMessageEntry({ key: 'a.key' });
    const firstDe = buildRaspMessageEntry({ key: 'a.key', language: 'de' });

    expect(raspMessageKeyRows([second, first, firstDe])).toEqual([
      { key: 'a.key', texts: [first, firstDe] },
      { key: 'b.key', texts: [second] },
    ]);
  });

  it('checks a key against the device contract and a text against its byte budget', () => {
    expect(isRaspMessageValid('bank.warn_1', 'Text')).toBe(true);
    expect(isRaspMessageValid('Bank', 'Text')).toBe(false);
    expect(isRaspMessageValid('bank', '   ')).toBe(false);
    expect(isRaspMessageValid('bank', 'ह'.repeat(400))).toBe(false);
    expect(isRaspMessageValid('a'.repeat(129), 'Text')).toBe(false);
  });
});

describe('raspCategoryName', () => {
  it('names a known category and keeps an unknown one as spelled', () => {
    expect(raspCategoryName('instr')).toBe(akMT('rasp.policy.categories.instr'));
    expect(raspCategoryName('quantum')).toBe('quantum');
  });
});

describe('isRaspMonitorBaseline', () => {
  it('takes a baseline whose every response is LOG alone', () => {
    expect(isRaspMonitorBaseline(buildRaspProfile({ isBaseline: true }))).toBe(true);

    expect(
      isRaspMonitorBaseline(
        buildRaspProfile({
          isBaseline: true,
          defaultResponses: { a: { action: 'LOG', requiresAgreement: true } },
        })
      )
    ).toBe(false);

    expect(isRaspMonitorBaseline(buildRaspProfile({ isBaseline: false }))).toBe(false);
  });
});

describe('raspRolloutPercent', () => {
  it.each([
    ['0', 0],
    ['100', 100],
    ['', null],
    ['101', null],
    ['12.5', null],
    ['-5', null],
  ])('reads %j as %j', (value, percent) => {
    expect(raspRolloutPercent(value)).toBe(percent);
  });
});
