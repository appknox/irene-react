import { faker } from '@faker-js/faker';
import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { createElement, type ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { queryClient } from '@irene/api/query-client';
import { ProjectEndpoints } from '@irene/api/services/project';
import { SBOM_SCAN_STATUS, type SbomScanStatus } from '@irene/api/services/sbom';

import { buildProject, buildSbomFile, buildSbomProject } from '@tests/factories';
import { buildAPITestURL, server } from '@tests/server';

import {
  dependencyTypeLabel,
  hasSbomScan,
  isSbomProjectVulnerable,
  isSbomScanCompleted,
  lastAnalysedAt,
  sbomProjectNeedsApp,
  useSbomProject,
} from './project';

const wrapper = ({ children }: Readonly<{ children: ReactNode }>) =>
  createElement(QueryClientProvider, { client: queryClient }, children);

describe('isSbomProjectVulnerable', () => {
  it('reads an app whose latest scan found a vulnerability as vulnerable', () => {
    expect(isSbomProjectVulnerable(buildSbomProject({ status: 'VULNERABLE' }))).toBe(true);
    expect(isSbomProjectVulnerable(buildSbomProject({ status: 'SECURE' }))).toBe(false);
    expect(isSbomProjectVulnerable(buildSbomProject({ status: null }))).toBe(false);
  });
});

describe('hasSbomScan', () => {
  it('reads an app with a latest scan as scanned and one without as never scanned', () => {
    expect(hasSbomScan(buildSbomProject({ latestSbFile: buildSbomFile() }))).toBe(true);
    expect(hasSbomScan(buildSbomProject({ latestSbFile: null }))).toBe(false);
    expect(hasSbomScan(buildSbomProject({ latestSbFile: buildSbomFile({ id: '' }) }))).toBe(false);
  });
});

describe('isSbomScanCompleted', () => {
  it('is true only while the latest scan has completed', () => {
    const scan = (status: SbomScanStatus) =>
      buildSbomProject({ latestSbFile: buildSbomFile({ status }) });

    expect(isSbomScanCompleted(scan(SBOM_SCAN_STATUS.COMPLETED))).toBe(true);
    expect(isSbomScanCompleted(scan(SBOM_SCAN_STATUS.IN_PROGRESS))).toBe(false);
    expect(isSbomScanCompleted(buildSbomProject({ latestSbFile: null }))).toBe(false);
  });
});

describe('dependencyTypeLabel', () => {
  it('capitalises the type, and dashes a missing one', () => {
    expect(dependencyTypeLabel(buildSbomProject({ dependencyType: 'direct' }))).toBe('Direct');
    expect(dependencyTypeLabel(buildSbomProject({ dependencyType: null }))).toBe('-');
  });
});

describe('lastAnalysedAt', () => {
  it("takes a past scan's own date over the latest analysis", () => {
    const [scannedAt, analysedAt] = [faker.date.past(), faker.date.past()].map((date) =>
      date.toISOString()
    );

    const project = buildSbomProject({ lastScaAnalysisOn: analysedAt });

    expect(lastAnalysedAt({ ...project, vulnerabilityScanCompletedAt: scannedAt })).toBe(scannedAt);
    expect(lastAnalysedAt({ ...project, vulnerabilityScanCompletedAt: null })).toBe(analysedAt);
  });
});

describe('sbomProjectNeedsApp', () => {
  it('needs the app for whichever field the SBOM project leaves out', () => {
    expect(sbomProjectNeedsApp(buildSbomProject())).toBe(false);
    expect(sbomProjectNeedsApp(buildSbomProject({ platform: null }))).toBe(true);
    expect(sbomProjectNeedsApp(buildSbomProject({ latestFileName: null }))).toBe(true);

    expect(sbomProjectNeedsApp(buildSbomProject({ iconUrl: '', latestFileIconUrl: null }))).toBe(
      true
    );

    expect(sbomProjectNeedsApp(buildSbomProject({ iconUrl: '' }))).toBe(false);
  });
});

describe('useSbomProject', () => {
  it('reads the app the SBOM belongs to when asked', async () => {
    queryClient.clear();

    const sbomProject = buildSbomProject();
    const app = buildProject({ id: Number(sbomProject.projectId) });

    server.use(
      http.get(buildAPITestURL(ProjectEndpoints.detail(sbomProject.projectId)), () =>
        HttpResponse.json(app)
      )
    );

    const { result } = renderHook(() => useSbomProject(sbomProject, { app: true }), { wrapper });

    expect(result.current.isPending).toBe(true);

    await waitFor(() => expect(result.current.app).toEqual(app));

    expect(result.current.isPending).toBe(false);
  });

  it('asks for no app unless it is asked for, so it is not left pending', () => {
    queryClient.clear();

    const request = vi.fn();

    server.use(
      http.get(buildAPITestURL(ProjectEndpoints.detail('*')), () => {
        request();

        return HttpResponse.json(buildProject());
      })
    );

    const { result } = renderHook(() => useSbomProject(buildSbomProject()), { wrapper });

    expect(result.current.isPending).toBe(false);
    expect(result.current.app).toBeUndefined();
    expect(request).not.toHaveBeenCalled();
  });

  it('has nothing to read before the SBOM project has loaded', () => {
    queryClient.clear();

    const request = vi.fn();

    server.use(
      http.get(buildAPITestURL(ProjectEndpoints.detail('*')), () => {
        request();

        return HttpResponse.json(buildProject());
      })
    );

    const { result } = renderHook(() => useSbomProject(undefined, { app: true }), { wrapper });

    expect(result.current.isPending).toBe(false);
    expect(result.current.app).toBeUndefined();
    expect(request).not.toHaveBeenCalled();
  });
});
