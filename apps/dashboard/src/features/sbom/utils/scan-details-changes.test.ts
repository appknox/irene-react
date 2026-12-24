import { describe, expect, it } from 'vitest';

import { SBOM_REACHABILITY_SCAN_STATUS } from '@irene/api/services/sbom';
import { buildSbomFile } from '@tests/factories';

import { readScanDetailsParams } from './list-params';
import { changedScanDetailsSearch, listViewChange, viewTabChange } from './scan-details-changes';

const completed = { reachabilityStatus: SBOM_REACHABILITY_SCAN_STATUS.COMPLETED };
const failed = { reachabilityStatus: SBOM_REACHABILITY_SCAN_STATUS.FAILED };

describe('scan details on the AI-BOM tab', () => {
  it('does not ask only for reachable components, as irene does after a tab click', () => {
    const params = readScanDetailsParams({ is_ai_component: 'true' }, buildSbomFile(completed));

    expect(params).toMatchObject({ view: 'insights', onlyReachable: false });
  });
});

describe('scan details before reachability completes', () => {
  it('opens insights only when the address names it', () => {
    const file = buildSbomFile(failed);

    expect(readScanDetailsParams({}, file).view).toBe('complete');
    expect(readScanDetailsParams({ tab: 'insights' }, file).view).toBe('insights');
    expect(readScanDetailsParams({ tab: 'insights' }, buildSbomFile()).view).toBe('complete');
  });

  it('names insights in the address unless the scan opened on it', () => {
    expect(viewTabChange('insights', { opensOnInsights: false }).addressTab).toBe('insights');
    expect(viewTabChange('insights', { opensOnInsights: true }).addressTab).toBeNull();
    expect(viewTabChange('complete', { opensOnInsights: true }).addressTab).toBe('complete');
  });

  it('keeps the view the scan opened on after reachability completes', () => {
    const file = buildSbomFile(completed);

    expect(readScanDetailsParams({}, file, false).view).toBe('complete');
    expect(readScanDetailsParams({ tab: 'insights' }, file, false).view).toBe('insights');
  });
});

describe('changedScanDetailsSearch', () => {
  it('keeps the filters, the offset and the tab under the list button', () => {
    const file = buildSbomFile(completed);

    const params = readScanDetailsParams(
      { tab: 'complete', component_offset: 25, component_type: 1, is_dependency: true },
      file
    );

    expect(changedScanDetailsSearch(params, listViewChange())).toEqual({
      tab: 'complete',
      component_limit: 25,
      component_offset: 25,
      component_type: 1,
      is_dependency: true,
      view_type: 'list',
    });
  });

  it('keeps the tree the user was on while a forced list is shown', () => {
    const params = readScanDetailsParams({ view_type: 'tree' }, buildSbomFile(completed));

    expect(changedScanDetailsSearch(params, { offset: 0 })).toMatchObject({ view_type: 'tree' });
  });
});
