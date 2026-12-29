import { AxiosError, AxiosHeaders } from 'axios';
import { describe, expect, it } from 'vitest';

import {
  getIntegrationErrorDetail,
  isInvalidProjectError,
  isInvalidThresholdError,
  isNotFoundError,
} from '@/features/projects/pages/project-settings/integrations/utils/errors';

/**
 * Builds the rejection a refused request leaves behind.
 *
 * @param status - The status the server refused with.
 * @param data - The body it refused with.
 * @returns The error the request rejected with.
 */
const refusal = (status: number, data: unknown) =>
  new AxiosError('refused', 'ERR_BAD_REQUEST', undefined, undefined, {
    status,
    statusText: '',
    data,
    headers: new AxiosHeaders(),
    config: { headers: new AxiosHeaders() },
  });

describe('reading why an integration refused', () => {
  it('reads the sentence the server gave', () => {
    expect(getIntegrationErrorDetail(refusal(404, { detail: 'Servicenow not integrated' }))).toBe(
      'Servicenow not integrated'
    );
  });

  it('reads an empty sentence where the server gave none', () => {
    expect(getIntegrationErrorDetail(new Error('offline'))).toBe('');
  });

  it('tells a complaint about the severity from any other', () => {
    expect(isInvalidThresholdError(refusal(400, { risk_threshold: ['Invalid'] }))).toBe(true);
    expect(isInvalidThresholdError(refusal(400, { riskThreshold: ['Invalid'] }))).toBe(true);
    expect(isInvalidThresholdError(refusal(400, { repo: ['Invalid'] }))).toBe(false);
  });

  it('tells a complaint about the chosen project or repository from any other', () => {
    expect(isInvalidProjectError(refusal(400, { account: ['Unknown'] }))).toBe(true);
    expect(isInvalidProjectError(refusal(400, { repo: ['Unknown'] }))).toBe(true);
    expect(isInvalidProjectError(refusal(400, { project_key: ['Unknown'] }))).toBe(true);
    expect(isInvalidProjectError(refusal(400, { project_name: ['Unknown'] }))).toBe(true);
    expect(isInvalidProjectError(refusal(400, { risk_threshold: ['Invalid'] }))).toBe(false);
  });

  it('tells a request that reached nothing from one that was refused', () => {
    expect(isNotFoundError(refusal(404, { detail: 'Not Found' }))).toBe(true);
    expect(isNotFoundError(refusal(403, { detail: 'Forbidden' }))).toBe(false);
  });
});
