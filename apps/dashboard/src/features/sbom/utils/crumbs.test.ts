import { describe, expect, it } from 'vitest';

import { akMT } from '@irene/translations/intl';
import { declaredCrumb } from '@irene/ui/ak-route-breadcrumbs/helpers';

import { sbomAppsCrumb } from './crumbs';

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
