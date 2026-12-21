import { useRouter, type AnyRouter } from '@tanstack/react-router';
import { describe, expect, it } from 'vitest';

import { renderWithRouterContext } from '@tests/render';
import type { SbomNavigation, SbomTarget } from '@/features/sbom/contexts/navigation-context';

import { useRouterSbomNavigation } from './use-router-sbom-navigation';

/** Renders the hook in a router and hands back what it built, with the router it moves. */
function openNavigation() {
  const held: { navigation?: SbomNavigation; router?: AnyRouter } = {};

  function Probe() {
    held.router = useRouter();
    held.navigation = useRouterSbomNavigation();

    return null;
  }

  renderWithRouterContext(<Probe />);

  return held;
}

describe('useRouterSbomNavigation', () => {
  it('addresses every SBOM page by the path irene serves it at', () => {
    const { navigation } = openNavigation();

    const targets: Array<[SbomTarget, string]> = [
      [{ page: 'apps' }, '/dashboard/sbom/apps'],
      [{ page: 'inventory' }, '/dashboard/sbom/component-inventory'],
      [{ page: 'appScans', projectId: '1' }, '/dashboard/sbom/apps/1/scans'],
      [{ page: 'scanDetails', projectId: '1', fileId: '2' }, '/dashboard/sbom/apps/1/scans/2'],

      [
        {
          page: 'componentDetails',
          projectId: '1',
          fileId: '2',
          componentId: '3',
          parentId: '4',
          tab: 'vulnerabilities',
        },
        '/dashboard/sbom/apps/1/scans/2/components/3/4/vulnerabilities',
      ],

      [{ page: 'file', fileId: '9' }, '/dashboard/file/9'],
    ];

    for (const [target, path] of targets) {
      expect(navigation?.hrefOf(target)).toBe(path);
    }
  });

  it('opens a page by adding a history entry', () => {
    const { navigation, router } = openNavigation();
    const before = router?.history.length ?? 0;

    navigation?.open({ page: 'scanDetails', projectId: '1', fileId: '2' });

    expect(router?.history.location.pathname).toBe('/dashboard/sbom/apps/1/scans/2');
    expect(router?.history.length).toBe(before + 1);
  });

  it('replaces the history entry when asked to', () => {
    const { navigation, router } = openNavigation();
    const before = router?.history.length ?? 0;

    navigation?.open({ page: 'appScans', projectId: '1' }, { replace: true });

    expect(router?.history.location.pathname).toBe('/dashboard/sbom/apps/1/scans');
    expect(router?.history.length).toBe(before);
  });
});
