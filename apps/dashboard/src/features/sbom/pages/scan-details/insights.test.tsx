import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { SBOM_REACHABILITY_SCAN_STATUS } from '@irene/api/services/sbom';
import { akMT } from '@irene/translations/intl';

import {
  buildScan,
  choose,
  element,
  lastRequest,
  listRows,
  openScan,
  query,
  setUpScanDetailsSession,
  vulnerable,
} from '@tests/sbom-scan-details';

import { buildApiSbomComponent } from '@tests/factories';

const REACHABILITY = SBOM_REACHABILITY_SCAN_STATUS;
const reached = { reachability_status: REACHABILITY.COMPLETED } as const;

setUpScanDetailsSession();

describe('SBOM reachability insights', () => {
  it('opens on insights when reachability completed, asking only for reachable components', async () => {
    const component = vulnerable();
    const scan = buildScan(reached, [component]);
    const { spies, user } = await openScan(scan);

    await waitFor(() => expect(listRows()).toHaveLength(1));

    expect(lastRequest(spies)).toMatchObject({ has_reachability: 'true' });

    expect(await element('sbom-scan-view-badge')).toHaveTextContent(
      String(scan.summary.component_count)
    );

    expect(query('sbom-scan-tree-button')).toBeNull();
    expect(query('sbom-column-filter', 'type')).toBeNull();
    expect(query('sbom-component-purl')).toHaveTextContent(component.bom_ref);

    expect(query('sbom-reachability-pill', 'reachable')).toHaveTextContent(
      `${akMT('sbomModule.reachability.pathFound')} ${component.reachability?.path_found_count}`
    );

    expect(query('sbom-reachability-pill', 'potential')).toBeNull();

    const more = await element('sbom-component-reachability-more');

    expect(more).toHaveTextContent('+2');
    await user.hover(more);

    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      `${akMT('sbomModule.reachability.potential')} ${component.reachability?.potential_count}`
    );
  });

  it('opens component insights from an insights row', async () => {
    const component = vulnerable();
    const scan = buildScan(reached, [component]);
    const { user, router } = await openScan(scan);

    await user.click(await element('sbom-component-purl'));

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(
        `${scan.path}/components/${component.id}/0/insights`
      )
    );
  });

  it.each([
    ['without a reachability record', null],
    ['after a skipped run', REACHABILITY.SKIPPED],
  ])('offers no insights switch %s', async (_case, status) => {
    await openScan(buildScan({ reachability_status: status }), '?view_type=list');
    await waitFor(() => expect(listRows()).toHaveLength(1));

    expect(query('sbom-scan-view-switch')).toBeNull();
    expect(query('sbom-column-filter', 'reachability')).toBeNull();
  });

  it('shows the complete SBOM when Complete is chosen, clearing the filters irene clears', async () => {
    const { user, router, spies } = await openScan(
      buildScan(reached, [vulnerable()]),
      '?component_query=abc&component_type=1&is_dependency=true&reachability=UNKNOWN&component_offset=25&ordering=name'
    );

    await user.click(await element('sbom-scan-view', 'complete'));
    await element('sbom-scan-tree');

    expect(router.state.location.search).toEqual({
      tab: 'complete',
      view_type: 'tree',
      component_limit: 25,
      component_offset: 0,
      ordering: 'name',
    });

    await user.click(await element('sbom-scan-view', 'insights'));
    await waitFor(() => expect(listRows()).toHaveLength(1));

    expect(router.state.location.search).not.toHaveProperty('tab');
    expect(lastRequest(spies)).toMatchObject({ has_reachability: 'true' });
  });

  it('offers View complete from an empty insights list, with no search', async () => {
    const { user, router } = await openScan(buildScan(reached, []));

    expect(await element('sbom-list-state-empty-title')).toHaveTextContent(
      akMT('sbomModule.reachabilityInsights.emptyTitle')
    );

    expect(query('sbom-scan-search')).toBeNull();

    await user.click(await element('sbom-component-view-complete'));

    await element('sbom-scan-tree');
    expect(router.state.location.search).toMatchObject({ tab: 'complete' });
  });

  it('words an empty insights list as in progress while reachability runs', async () => {
    const { user, router } = await openScan(
      buildScan({ reachability_status: REACHABILITY.IN_PROGRESS }, []),
      '?view_type=list'
    );

    await user.click(await element('sbom-scan-view', 'insights'));

    await waitFor(() =>
      expect(query('sbom-list-state-empty-title')).toHaveTextContent(
        akMT('sbomModule.reachabilityInsights.inProgressTitle')
      )
    );

    expect(router.state.location.search).toMatchObject({ tab: 'insights' });
  });

  it('drops a stale tab=complete and leaves the rest of the address as it is', async () => {
    const { router } = await openScan(
      buildScan({ is_outdated: true }),
      '?tab=complete&view_type=tree'
    );

    await waitFor(() => expect(router.state.location.search).toEqual({ view_type: 'tree' }));
  });

  it('shows not applicable and a verdict in the reachability column', async () => {
    const safe = buildApiSbomComponent({ vulnerabilities_count: 0 });

    const exposed = vulnerable({
      reachability: {
        verdict: 'UNKNOWN',
        exposure: 'CONFIRMED_EXPOSURE',
        path_found_count: 1,
        unknown_count: 0,
        advisory_count: 1,
      },
    });

    const { user } = await openScan(
      buildScan(reached, [safe, exposed, vulnerable({ reachability: null })]),
      '?tab=complete&view_type=list'
    );

    await waitFor(() => expect(listRows()).toHaveLength(3));

    expect(
      document.querySelectorAll('[data-test-sbom-component-reachability="not-applicable"]')
    ).toHaveLength(2);

    const verdict = await element(
      'sbom-reachability-status',
      akMT('sbomModule.reachability.pathFound')
    );

    await user.hover(verdict);

    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      akMT('sbomModule.reachability.explanation.reachable')
    );
  });

  it.each([
    ['analysing', REACHABILITY.IN_PROGRESS, 'analyzing', '?view_type=list'],
    ['not run', REACHABILITY.FAILED, 'not-run', '?view_type=list'],
  ])('shows %s in the reachability column', async (_case, status, state, search) => {
    const error = 'Binary could not be read';

    const scan = buildScan({ reachability_status: status, reachability_error: error }, [
      vulnerable(),
    ]);

    const { user } = await openScan(scan, search);
    const cell = await element('sbom-component-reachability', state);

    if (state === 'not-run') {
      await user.hover(cell);
      expect(await screen.findByRole('tooltip')).toHaveTextContent(error);
    }

    await user.click(await element('sbom-scan-view', 'insights'));

    expect(await element('sbom-component-reachability', state)).toBeVisible();
  });

  it('filters by reachability exposure', async () => {
    const { user, spies } = await openScan(
      buildScan(reached, [vulnerable()]),
      '?tab=complete&view_type=list'
    );

    await choose(user, 'reachability', 'POTENTIAL_EXPOSURE');

    await waitFor(() =>
      expect(lastRequest(spies)).toMatchObject({ reachability: 'POTENTIAL_EXPOSURE' })
    );
  });
});
