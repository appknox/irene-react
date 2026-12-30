import { faker } from '@faker-js/faker';
import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { createElement, type ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { queryClient } from '@irene/api/query-client';
import { ProjectEndpoints } from '@irene/api/services/project';
import { SBOM_SCAN_STATUS, type SbomScanStatus } from '@irene/api/services/sbom';

import {
  buildApiSbomFile,
  buildProject,
  buildProjectLastFile,
  buildSbomFile,
  buildSbomProject,
} from '@tests/factories';

import { mockSbomModule } from '@tests/sbom';
import { buildAPITestURL, server } from '@tests/server';

import {
  dependencyTypeLabel,
  hasSbomScan,
  isLatestScanUnread,
  isSbomScanCompleted,
  lastAnalysedAt,
  latestScanId,
  sbomProjectNeedsApp,
  useSbomProject,
} from './project';

const wrapper = ({ children }: Readonly<{ children: ReactNode }>) =>
  createElement(QueryClientProvider, { client: queryClient }, children);

describe('hasSbomScan', () => {
  it('reads an app with a latest scan as scanned and one without as never scanned', () => {
    expect(hasSbomScan(buildSbomProject({ latestSbFile: buildSbomFile() }))).toBe(true);
    expect(hasSbomScan(buildSbomProject({ latestSbFile: null, latestSbFileId: null }))).toBe(false);
    expect(hasSbomScan(buildSbomProject({ latestSbFile: buildSbomFile({ id: '' }) }))).toBe(false);
  });
});

describe('a latest scan of which only the id is known', () => {
  const project = buildSbomProject({ latestSbFile: null });

  it('counts as a scan, which has not been read', () => {
    expect(latestScanId(project)).toBe(project.latestSbFileId);
    expect(hasSbomScan(project)).toBe(true);
    expect(isLatestScanUnread(project)).toBe(true);
  });

  it('is told from a scan the list carries, and from no scan', () => {
    const latestSbFile = buildSbomFile();

    expect(latestScanId(buildSbomProject({ latestSbFile }))).toBe(latestSbFile.id);
    expect(isLatestScanUnread(buildSbomProject({ latestSbFile }))).toBe(false);

    expect(isLatestScanUnread(buildSbomProject({ latestSbFile: null, latestSbFileId: null }))).toBe(
      false
    );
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

  it('shows the app it holds at once, and reads it again once it is stale', async () => {
    queryClient.clear();
    vi.useFakeTimers({ toFake: ['Date'] });

    const sbomProject = buildSbomProject();
    const app = buildProject({ last_file: buildProjectLastFile() });
    const uploaded = { ...app, last_file: buildProjectLastFile() };
    const answers = [app, uploaded];

    server.use(
      http.get(buildAPITestURL(ProjectEndpoints.detail('*')), () =>
        HttpResponse.json(answers.shift())
      )
    );

    const open = () => renderHook(() => useSbomProject(sbomProject, { app: true }), { wrapper });
    const first = open();

    await waitFor(() => expect(first.result.current.app).toEqual(app));
    first.unmount();

    vi.setSystemTime(Date.now() + 60_000);

    const second = open();

    expect(second.result.current.app).toEqual(app);
    expect(second.result.current.isPending).toBe(false);
    await waitFor(() => expect(second.result.current.app).toEqual(uploaded));

    vi.useRealTimers();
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

  it('fills in the latest scan of a project that came with its id alone', async () => {
    queryClient.clear();

    const scan = buildApiSbomFile();
    const project = buildSbomProject({ latestSbFile: null, latestSbFileId: String(scan.id) });
    const spies = mockSbomModule({ file: scan });

    const { result } = renderHook(() => useSbomProject(project, { latestScan: true }), { wrapper });

    expect(result.current.isPending).toBe(true);

    await waitFor(() =>
      expect(result.current.project?.latestSbFile).toMatchObject({
        id: String(scan.id),
        status: scan.status,
      })
    );

    expect(spies.file).toHaveBeenCalledOnce();
    expect(result.current.isPending).toBe(false);
  });

  it.each([
    ['came with its scan', { latestSbFile: buildSbomFile() }],
    ['has no scan', { latestSbFile: null, latestSbFileId: null }],
  ])('asks for no scan of a project that %s', (_, overrides) => {
    queryClient.clear();

    const project = buildSbomProject(overrides);
    const spies = mockSbomModule();

    const { result } = renderHook(() => useSbomProject(project, { latestScan: true }), { wrapper });

    expect(result.current.isPending).toBe(false);
    expect(result.current.project).toBe(project);
    expect(spies.file).not.toHaveBeenCalled();
  });
});
