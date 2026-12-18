import { describe, expect, it } from 'vitest';

import { akMT } from '@irene/translations/intl';
import { buildRaspEventRow } from '@tests/factories/rasp-threats';

import { isRaspRenderableEvent, partitionRaspEvents, raspEventIdOf, raspReactionOf } from './utils';

describe('isRaspRenderableEvent', () => {
  it('accepts an event carrying every field a threat is shown with', () => {
    expect(isRaspRenderableEvent(buildRaspEventRow())).toBe(true);
  });

  it.each([null, 'evt_1', 42])('refuses %s, which is no stored event', (row) => {
    expect(isRaspRenderableEvent(row)).toBe(false);
  });

  it('refuses an event whose risk score is not a finite number', () => {
    expect(isRaspRenderableEvent({ ...buildRaspEventRow(), riskScore: Number.NaN })).toBe(false);
  });
});

describe('partitionRaspEvents', () => {
  it('keeps the incomplete events apart, as stored', () => {
    const complete = buildRaspEventRow();
    const incomplete = { ...buildRaspEventRow(), osVersion: '' };

    expect(partitionRaspEvents([complete, incomplete, null])).toEqual({
      complete: [complete],
      incomplete: [incomplete, null],
    });
  });
});

describe('raspEventIdOf', () => {
  it('reads the id of an incomplete event that carries one', () => {
    const row = { ...buildRaspEventRow(), threatId: '' };

    expect(raspEventIdOf(row)).toBe(row.eventId);
  });

  it.each([null, {}, { eventId: '' }, { eventId: 7 }])('reads no id from %j', (row) => {
    expect(raspEventIdOf(row)).toBeUndefined();
  });
});

describe('raspReactionOf', () => {
  it.each([
    ['TERMINATE', 'closed'],
    ['RESTRICT', 'blocked'],
    ['WARN', 'warned'],
    ['log', 'monitoring'],
  ] as const)('reads %s as %s', (action, status) => {
    expect(raspReactionOf(action)).toEqual({
      status,
      label: akMT(`rasp.threats.reaction.${status}`),
    });
  });

  it('reads an action the wire does not define as sent, on the neutral chip', () => {
    expect(raspReactionOf('QUARANTINE')).toEqual({ status: 'off', label: 'quarantine' });
  });
});
