import { faker } from '@faker-js/faker';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import { HTTP_STATUS_CODES } from '@irene/constants';

import {
  ReportingSettingsEndpoints,
  ReportingSettingsService,
  type ApiReportingSettings,
} from '@irene/api/services/reporting-settings';

import { buildAPITestURL, server } from '@tests/server';

const SETTINGS_URL = buildAPITestURL(ReportingSettingsEndpoints.detail());

describe('ReportingSettingsService.getSettings', () => {
  it('returns the mode, its capabilities and the allowance as Luna sent them', async () => {
    const settings: ApiReportingSettings = {
      mode: 'advanced',
      capabilities: ['generate', 'preview', 'download', 'visualize', 'save'],
      monthly_report_limit: faker.number.int({ min: 50, max: 500 }),
      usage_left: faker.number.int({ min: 0, max: 49 }),
    };

    server.use(http.get(SETTINGS_URL, () => HttpResponse.json(settings)));

    await expect(ReportingSettingsService.getSettings()).resolves.toEqual(settings);
  });

  it('rejects when Luna refuses the request', async () => {
    server.use(
      http.get(SETTINGS_URL, () =>
        HttpResponse.json({ detail: 'no' }, { status: HTTP_STATUS_CODES.FORBIDDEN })
      )
    );

    await expect(ReportingSettingsService.getSettings()).rejects.toBeDefined();
  });
});
