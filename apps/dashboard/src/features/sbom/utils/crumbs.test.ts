import { faker } from '@faker-js/faker';
import { describe, expect, it } from 'vitest';

import { akMT } from '@irene/translations/intl';
import { declaredCrumb } from '@irene/ui/ak-route-breadcrumbs/helpers';

import {
  sbomAppScansCrumb,
  sbomAppScansRouteCrumb,
  sbomAppsCrumb,
  sbomScanDetailsRouteCrumb,
  sbomScanDetailsTitle,
} from './crumbs';

describe('sbomAppsCrumb', () => {
  it('starts the trail again at the software composition analysis list', () => {
    expect(sbomAppsCrumb()).toMatchObject({
      title: akMT('sbomModule.scaBreadcrumbTitle'),
      to: '/dashboard/sbom/apps',
      isRootCrumb: true,
    });
  });

  it('reads a step the host recorded under its apps route back as this page', () => {
    expect(declaredCrumb('authenticated.dashboard.sbom.apps')?.to).toBe('/dashboard/sbom/apps');
  });
});

describe('sbomAppScansCrumb', () => {
  it('names past analyses by the app and hangs them off the list of apps', () => {
    const projectId = String(faker.number.int({ min: 1, max: 9999 }));
    const name = faker.commerce.productName();

    expect(sbomAppScansCrumb(projectId, name)).toMatchObject({
      title: `${akMT('sbomModule.pastSbomAnalyses')} (${name})`,
      route: 'authenticated.dashboard.sbom.app-scans',
      to: `/dashboard/sbom/apps/${projectId}/scans`,
      models: [projectId],
      parentCrumb: sbomAppsCrumb(),
    });
  });

  it('reads undefined in the brackets while the app has no name, as irene does', () => {
    expect(sbomAppScansCrumb('1').title).toBe(`${akMT('sbomModule.pastSbomAnalyses')} (undefined)`);
  });

  it('reads the project from the path and the name from what the route loaded', () => {
    const name = faker.commerce.productName();

    const crumb = sbomAppScansRouteCrumb({
      params: { sbomProjectId: '7' },
      search: {},
      context: { appName: name },
      pathname: '/dashboard/sbom/apps/7/scans',
    });

    expect(crumb.title).toContain(name);
    expect(crumb.models).toEqual(['7']);
  });

  it('treats a context without a name as having none', () => {
    const crumb = sbomAppScansRouteCrumb({
      params: { sbomProjectId: '7' },
      search: {},
      context: undefined,
      pathname: '/dashboard/sbom/apps/7/scans',
    });

    expect(crumb.title).toBe(`${akMT('sbomModule.pastSbomAnalyses')} (undefined)`);
  });
});

describe('a step the host recorded for one record', () => {
  const projectId = String(faker.number.int({ min: 1, max: 9999 }));
  const fileId = String(faker.number.int({ min: 1, max: 9999 }));

  it('goes to that record’s page', () => {
    expect(declaredCrumb('authenticated.dashboard.sbom.app-scans', [projectId])?.to).toBe(
      `/dashboard/sbom/apps/${projectId}/scans`
    );

    expect(
      declaredCrumb('authenticated.dashboard.sbom.scan-details', [projectId, fileId])?.to
    ).toBe(`/dashboard/sbom/apps/${projectId}/scans/${fileId}`);
  });

  it('declares no page for a step that does not name its whole record', () => {
    expect(declaredCrumb('authenticated.dashboard.sbom.app-scans')).toBeUndefined();

    expect(declaredCrumb('authenticated.dashboard.sbom.scan-details', [projectId])).toBeUndefined();
  });
});

describe('the scan details step', () => {
  it('names the scan by the app and sits under the apps list', () => {
    const name = faker.commerce.productName();

    const crumb = sbomScanDetailsRouteCrumb({
      params: { sbomProjectId: '7', sbomFileId: '9' },
      search: {},
      context: { appName: name },
      pathname: '/dashboard/sbom/apps/7/scans/9',
    });

    expect(crumb).toMatchObject({
      title: `${akMT('sbomModule.allComponentsAndVulnerabilities')} (${name})`,
      to: '/dashboard/sbom/apps/7/scans/9',
      models: ['7', '9'],
      parentCrumb: sbomAppsCrumb(),
    });

    expect(sbomScanDetailsTitle()).toBe(`${akMT('scanDetails')} | ${akMT('SBOM')}`);
  });
});
