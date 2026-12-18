import { faker } from '@faker-js/faker';
import { AxiosError, AxiosHeaders } from 'axios';
import { describe, expect, it } from 'vitest';

import { akMT } from '@irene/translations/intl';

import { raspRefusalText, readRaspRefusal } from './refusal';

/** A request rasp-api refused with this status and body, as axios rejects it. */
const refusedWith = (status: number, data: unknown) =>
  new AxiosError('Request failed', 'ERR_BAD_REQUEST', undefined, undefined, {
    status,
    statusText: '',
    headers: {},
    config: { headers: new AxiosHeaders() },
    data,
  });

describe('readRaspRefusal', () => {
  it('reads the status, the reason and the detail rasp-api refused with', () => {
    const reason = faker.lorem.slug();
    const detail = faker.lorem.sentence();

    expect(readRaspRefusal(refusedWith(403, { reason, detail }))).toEqual({
      status: 403,
      reason,
      detail,
    });
  });

  it('reads the sentence from `error` when the body carries no `detail`', () => {
    const sentence = faker.lorem.sentence();

    expect(readRaspRefusal(refusedWith(409, { error: sentence })).detail).toBe(sentence);
  });

  it("falls back to the client's own message when the body names no reason", () => {
    expect(readRaspRefusal(refusedWith(404, 'not json'))).toEqual({
      status: 404,
      reason: '',
      detail: 'Request failed',
    });
  });

  it('leaves the detail empty for a reason with no sentence', () => {
    const reason = faker.lorem.slug();

    expect(readRaspRefusal(refusedWith(402, { reason })).detail).toBe('');
  });

  it('reads nothing but the message of a failure that never reached the server', () => {
    expect(readRaspRefusal(new Error('Network Error'))).toEqual({
      status: undefined,
      reason: '',
      detail: 'Network Error',
    });
  });

  it('reads nothing from a rejection that is not an error', () => {
    expect(readRaspRefusal('refused')).toEqual({ status: undefined, reason: '', detail: '' });
  });
});

describe('raspRefusalText', () => {
  it('states the reason verbatim, then the sentence', () => {
    const reason = 'license_expired';
    const detail = faker.lorem.sentence();

    expect(raspRefusalText(refusedWith(402, { reason, detail }))).toBe(`${reason} — ${detail}`);
  });

  it('states the reason once when the sentence only repeats it', () => {
    expect(
      raspRefusalText(refusedWith(402, { reason: 'license_expired', detail: 'license_expired' }))
    ).toBe('license_expired');
  });

  it('states the reason alone when there is no sentence', () => {
    expect(raspRefusalText(refusedWith(402, { reason: 'license_revoked' }))).toBe(
      'license_revoked'
    );
  });

  it('states the sentence alone when there is no reason', () => {
    const detail = faker.lorem.sentence();

    expect(raspRefusalText(refusedWith(400, { detail }))).toBe(detail);
  });

  it('says the refusal carried no reason when it carried nothing', () => {
    expect(raspRefusalText(undefined)).toBe(akMT('rasp.common.refusalWithoutReason'));
  });
});
