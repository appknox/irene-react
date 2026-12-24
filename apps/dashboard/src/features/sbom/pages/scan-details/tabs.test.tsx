import { waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import {
  buildScan,
  element,
  lastRequest,
  listRows,
  openScan,
  query,
  setUpScanDetailsSession,
} from '@tests/sbom-scan-details';

import { SBOM_REACHABILITY_SCAN_STATUS } from '@irene/api/services/sbom';
import { akMT } from '@irene/translations/intl';

setUpScanDetailsSession();

describe('SBOM scan details tabs and overview', () => {
  it('shows total, library, framework and file counts from the scan summary', async () => {
    const scan = buildScan();

    await openScan(scan);

    const counts = [
      [akMT('sbomModule.totalComponents'), scan.summary.component_count],
      [akMT('library'), scan.summary.library_count],
      [akMT('framework'), scan.summary.framework_count],
      [akMT('file'), scan.summary.file_count],
    ] as const;

    for (const [label, count] of counts) {
      expect(await element('sbom-summary-bar-item', label)).toHaveTextContent(`-${count}`);
    }
  });

  it('shows SBOM and AI-BOM tabs when the file is not outdated, the AI-BOM one asking for AI components', async () => {
    const scan = buildScan({ reachability_status: SBOM_REACHABILITY_SCAN_STATUS.COMPLETED });
    const { user, spies, router } = await openScan(scan, '?view_type=list');

    await waitFor(() => expect(lastRequest(spies)).toMatchObject({ has_reachability: 'true' }));

    await user.click(await element('sbom-scan-tab', 'aibom'));

    expect(await element('sbom-scan-ai-bom')).toBeInTheDocument();
    expect(router.state.location.search).toMatchObject({ is_ai_component: true });

    await waitFor(() => expect(lastRequest(spies)).toMatchObject({ is_ai_component: 'true' }));
    expect(lastRequest(spies)).not.toHaveProperty('has_reachability');
  });

  it('shows an Overview heading, no toolbar and the list for an outdated file even with view_type=tree', async () => {
    const { spies } = await openScan(buildScan({ is_outdated: true }), '?view_type=tree');

    expect(await element('sbom-scan-overview-title')).toHaveTextContent(akMT('overview'));
    await waitFor(() => expect(listRows()).toHaveLength(1));

    expect(query('sbom-scan-tab')).toBeNull();
    expect(query('sbom-scan-toolbar')).toBeNull();
    expect(lastRequest(spies)).not.toHaveProperty('type');
  });

  it('asks for the tree roots alone under tree view, and sends the list filters in list view', async () => {
    const { user, spies } = await openScan(buildScan());

    expect(await element('sbom-tree-label')).toBeInTheDocument();
    expect(spies.fileComponents).toHaveBeenCalledTimes(1);
    expect(lastRequest(spies)).toEqual({ type: '1', limit: '25', offset: '0' });

    await user.click(await element('sbom-scan-list-button'));
    await waitFor(() => expect(listRows()).toHaveLength(1));

    expect(lastRequest(spies)).toEqual({ limit: '25', offset: '0', is_ai_component: 'false' });
  });

  it('clears type, dependency, AI filters and search when tree view is chosen', async () => {
    const { user, router } = await openScan(
      buildScan(),
      '?view_type=list&component_type=1&is_dependency=true&is_ai_component=false&component_query=abc&ordering=name'
    );

    await user.click(await element('sbom-scan-tree-button'));
    await element('sbom-scan-tree');

    expect(router.state.location.search).toEqual({
      view_type: 'tree',
      component_limit: 25,
      component_offset: 0,
      is_ai_component: false,
      ordering: 'name',
    });
  });

  it('resets search, AI class, confidence, type, dependency, ordering and offset when the tab changes', async () => {
    const { user, router } = await openScan(
      buildScan(),
      '?view_type=list&component_type=1&is_dependency=true&component_query=abc&ordering=name&ai_artifact_class=model&ai_confidence=high&component_offset=25'
    );

    await user.click(await element('sbom-scan-tab', 'aibom'));
    await element('sbom-scan-ai-bom');

    expect(router.state.location.search).toEqual({
      view_type: 'list',
      component_limit: 25,
      component_offset: 0,
      is_ai_component: true,
    });
  });
});
