import { faker } from '@faker-js/faker';
import { describe, expect, it } from 'vitest';

import { SBOM_REACHABILITY_SCAN_STATUS } from '@irene/api/services/sbom';
import { buildSbomFile } from '@tests/factories';

import {
  appScansSearch,
  appsListParams,
  appsSearch,
  inventoryListParams,
  inventorySearch,
  isAiBomListFiltered,
  readAppScansParams,
  readAppsParams,
  readInventoryParams,
  readScanDetailsParams,
  scanDetailsComponentQuery,
  scanDetailsSearch,
} from './list-params';

describe('apps list', () => {
  it('fills the apps defaults: limit 10, offset 0, platform -1', () => {
    expect(readAppsParams({})).toEqual({ limit: 10, offset: 0, query: '', platform: -1 });
  });

  it('reads the numbers whether the address gave text or numbers, and ignores what is not one', () => {
    const query = faker.lorem.word();

    expect(
      readAppsParams({ app_limit: '25', app_offset: 50, app_query: query, app_platform: 'abc' })
    ).toEqual({ limit: 25, offset: 50, query, platform: -1 });
  });

  it('drops a cleared filter from the search', () => {
    expect(appsSearch({ limit: 10, offset: 0, query: '', platform: -1 })).toEqual({
      app_limit: 10,
      app_offset: 0,
    });

    const query = faker.lorem.word();

    expect(appsSearch({ query, platform: 0 })).toEqual({ app_query: query, app_platform: 0 });
  });

  it('asks for the page, the text and the platform', () => {
    const params = readAppsParams({ app_query: 'x', app_platform: 1 });

    expect(appsListParams(params)).toEqual({ limit: 10, offset: 0, q: 'x', platform: 1 });
  });
});

describe('past analyses', () => {
  it('fills limit 10 and offset 0 and writes both to the search', () => {
    expect(readAppScansParams({})).toEqual({ limit: 10, offset: 0 });

    expect(appScansSearch({ limit: 25, offset: 0 })).toEqual({
      scan_limit: 25,
      scan_offset: 0,
    });
  });
});

describe('component inventory', () => {
  it('fills limit 50, offset 0 and every type', () => {
    expect(readInventoryParams({})).toEqual({ limit: 50, offset: 0, query: '', componentType: '' });
  });

  it('sends the type only when one is chosen, and drops a cleared type from the search', () => {
    const query = faker.lorem.word();

    expect(inventoryListParams({ limit: 50, offset: 0, query, componentType: '' })).toEqual({
      limit: 50,
      offset: 0,
      q: query,
    });

    expect(inventoryListParams({ limit: 50, offset: 0, query, componentType: 'library' })).toEqual({
      limit: 50,
      offset: 0,
      q: query,
      component_type: 'library',
    });

    expect(inventorySearch({ query, componentType: '' })).toEqual({ component_query: query });
  });
});

describe('scan details', () => {
  const completed = { reachabilityStatus: SBOM_REACHABILITY_SCAN_STATUS.COMPLETED };

  it('fills the defaults: limit 25, the tree, every type, the SBOM tab', () => {
    expect(readScanDetailsParams({}, buildSbomFile())).toMatchObject({
      limit: 25,
      offset: 0,
      query: '',
      componentType: -1,
      isDependency: null,
      isAiComponent: 'false',
      viewType: 'tree',
      tab: 'sbom',
      view: 'complete',
      onlyReachable: false,
      hasStaleCompleteTab: false,
    });
  });

  it('forces list view and the SBOM tab for an outdated file', () => {
    const file = buildSbomFile({ isOutdated: true });

    expect(
      readScanDetailsParams({ view_type: 'tree', is_ai_component: 'true' }, file)
    ).toMatchObject({
      viewType: 'list',
      sbomViewType: 'list',
      isAiComponent: 'false',
      tab: 'sbom',
    });
  });

  it('forces list view on the AI-BOM tab', () => {
    const params = readScanDetailsParams(
      { view_type: 'tree', is_ai_component: 'true' },
      buildSbomFile()
    );

    expect(params).toMatchObject({
      tab: 'aibom',
      isAiComponent: 'true',
      viewType: 'list',
      sbomViewType: 'tree',
    });
  });

  it('opens insights as a list of the reachable components when reachability completed', () => {
    const params = readScanDetailsParams({}, buildSbomFile(completed));

    expect(params).toMatchObject({ view: 'insights', viewType: 'list', onlyReachable: true });
  });

  it('opens the full SBOM when the address asks for it with ?tab=complete', () => {
    const params = readScanDetailsParams({ tab: 'complete' }, buildSbomFile(completed));

    expect(params).toMatchObject({ view: 'complete', viewType: 'tree', onlyReachable: false });
  });

  it('flags ?tab=complete on a scan without reachability so the page can drop it', () => {
    expect(readScanDetailsParams({ tab: 'complete' }, buildSbomFile())).toMatchObject({
      hasStaleCompleteTab: true,
    });

    expect(
      readScanDetailsParams(
        { tab: 'complete' },
        buildSbomFile({ reachabilityStatus: SBOM_REACHABILITY_SCAN_STATUS.SKIPPED })
      ).hasStaleCompleteTab
    ).toBe(true);
  });

  it('reads any view type but "tree" as the list', () => {
    expect(readScanDetailsParams({ view_type: 'grid' }, buildSbomFile()).viewType).toBe('list');
  });

  it('reads an empty component_type as 0 and an empty view_type as the list, as irene does', () => {
    const params = readScanDetailsParams({ component_type: '', view_type: '' }, buildSbomFile());

    expect(params).toMatchObject({ componentType: 0, viewType: 'list' });
  });

  it('drops a cleared filter from the search', () => {
    const query = faker.lorem.word();

    expect(
      scanDetailsSearch({
        limit: 25,
        query,
        componentType: -1,
        isDependency: null,
        ordering: '',
        view: 'insights',
      })
    ).toEqual({ component_limit: 25, component_query: query });

    expect(scanDetailsSearch({ view: 'complete', componentType: 2, viewType: 'list' })).toEqual({
      tab: 'complete',
      component_type: 2,
      view_type: 'list',
    });
  });

  it('asks a list for the page and the AI flag alone when no filter is set', () => {
    const params = readScanDetailsParams({ view_type: 'list' }, buildSbomFile());

    expect(scanDetailsComponentQuery(params)).toEqual({
      limit: 25,
      offset: 0,
      is_ai_component: false,
    });
  });

  it('asks the tree for its roots alone', () => {
    const params = readScanDetailsParams(
      { component_query: 'x', component_limit: 10 },
      buildSbomFile()
    );

    expect(scanDetailsComponentQuery(params)).toEqual({ limit: 10, offset: 0, type: 1 });
  });

  it('counts only a search or an AI type as a filter of the AI-BOM list', () => {
    const file = buildSbomFile();
    const read = (search: Record<string, string>) => readScanDetailsParams(search, file);

    expect(isAiBomListFiltered(read({ component_query: 'abc' }))).toBe(true);
    expect(isAiBomListFiltered(read({ ai_artifact_class: 'model' }))).toBe(true);

    expect(
      isAiBomListFiltered(
        read({
          component_query: '  ',
          component_type: '2',
          is_dependency: 'true',
          reachability: 'x',
        })
      )
    ).toBe(false);
  });

  it('asks a list for the filters that are set and nothing else', () => {
    const params = readScanDetailsParams(
      {
        view_type: 'list',
        component_query: ' abc ',
        is_dependency: 'true',
        component_type: 1,
        ai_artifact_class: 'model',
        ai_confidence: 'high',
        ordering: '-name',
        reachability: 'REACHABLE',
      },
      buildSbomFile(completed)
    );

    expect(
      scanDetailsComponentQuery({ ...params, view: 'complete', onlyReachable: false })
    ).toEqual({
      limit: 25,
      offset: 0,
      q: 'abc',
      is_dependency: true,
      component_type: 'library',
      is_ai_component: false,
      ai_artifact_class: 'model',
      ai_confidence: 'high',
      ordering: '-name',
      reachability: 'REACHABLE',
    });

    expect(scanDetailsComponentQuery(params)).toMatchObject({ has_reachability: true });
  });
});
