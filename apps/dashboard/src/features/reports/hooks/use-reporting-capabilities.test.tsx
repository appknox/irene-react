import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';
import type { ReactNode } from 'react';

import { queryClient } from '@irene/api';
import { ReportingSettingsEndpoints } from '@irene/api/services/reporting-settings';
import { storeSession } from '@irene/api/utils/session';
import { HTTP_STATUS_CODES } from '@irene/constants';

import { buildSession } from '@tests/factories';
import { mockReportingSettings } from '@tests/reports';
import { buildAPITestURL, server } from '@tests/server';

import { useReportingCapabilities } from './use-reporting-capabilities';

const wrapper = ({ children }: Readonly<{ children: ReactNode }>) => (
  <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
);

describe('useReportingCapabilities', () => {
  beforeEach(() => {
    queryClient.clear();
    storeSession(buildSession());
  });

  it('grants nothing while the settings are being read', () => {
    mockReportingSettings('advanced');

    const { result } = renderHook(() => useReportingCapabilities(), { wrapper });

    expect(result.current.isPending).toBe(true);
    expect(result.current.can('visualize')).toBe(false);
    expect(result.current.can('save')).toBe(false);
  });

  it('grants what Luna lists for Basic, and withholds the rest', async () => {
    mockReportingSettings('basic');

    const { result } = renderHook(() => useReportingCapabilities(), { wrapper });

    await waitFor(() => expect(result.current.isPending).toBe(false));

    expect(result.current.can('download')).toBe(true);
    expect(result.current.can('visualize')).toBe(false);
    expect(result.current.can('save')).toBe(false);
  });

  it('grants what Luna lists for Advanced', async () => {
    mockReportingSettings('advanced');

    const { result } = renderHook(() => useReportingCapabilities(), { wrapper });

    await waitFor(() => expect(result.current.can('save')).toBe(true));

    expect(result.current.can('visualize')).toBe(true);
  });

  it('grants nothing advanced when the settings cannot be read', async () => {
    server.use(
      http.get(buildAPITestURL(ReportingSettingsEndpoints.detail()), () =>
        HttpResponse.json({ detail: 'no' }, { status: HTTP_STATUS_CODES.FORBIDDEN })
      )
    );

    const { result } = renderHook(() => useReportingCapabilities(), { wrapper });

    await waitFor(() => expect(result.current.isPending).toBe(false), { timeout: 5000 });

    expect(result.current.can('save')).toBe(false);
  });
});
