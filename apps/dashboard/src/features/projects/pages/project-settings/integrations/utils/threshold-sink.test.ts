import { AxiosError, AxiosHeaders } from 'axios';
import { describe, expect, it } from 'vitest';

import { getThresholdSinkState } from '@/features/projects/pages/project-settings/integrations/utils/threshold-sink';

const DETAILS = {
  notIntegrated: 'Servicenow not integrated',
  notConnected: 'Servicenow not connected',
};

/**
 * Builds the rejection a refused read leaves behind.
 *
 * @param detail - The sentence the server refused with.
 * @returns The error the read rejected with.
 */
const refusal = (detail: string) =>
  new AxiosError('refused', 'ERR_BAD_REQUEST', undefined, undefined, {
    status: 404,
    statusText: '',
    data: { detail },
    headers: new AxiosHeaders(),
    config: { headers: new AxiosHeaders() },
  });

describe('why a threshold-only integration could not be read', () => {
  it('reports neither state where the read succeeded', () => {
    expect(getThresholdSinkState(null, DETAILS)).toEqual({ noIntegration: false, noAccess: false });

    expect(getThresholdSinkState(undefined, DETAILS)).toEqual({
      noIntegration: false,
      noAccess: false,
    });
  });

  it('reports the integration as missing where the organization never connected it', () => {
    expect(getThresholdSinkState(refusal(DETAILS.notIntegrated), DETAILS)).toEqual({
      noIntegration: true,
      noAccess: false,
    });
  });

  it('reports access as withheld where the account cannot see it', () => {
    expect(getThresholdSinkState(refusal(DETAILS.notConnected), DETAILS)).toEqual({
      noIntegration: false,
      noAccess: true,
    });
  });

  it('reports both where the server has no such path', () => {
    expect(getThresholdSinkState(refusal('Not Found'), DETAILS)).toEqual({
      noIntegration: true,
      noAccess: true,
    });
  });

  it('reports neither for a refusal it does not know', () => {
    expect(getThresholdSinkState(refusal('Server exploded'), DETAILS)).toEqual({
      noIntegration: false,
      noAccess: false,
    });
  });
});
