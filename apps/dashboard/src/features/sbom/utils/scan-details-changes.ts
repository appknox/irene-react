import {
  scanDetailsSearch,
  type ScanDetailsParams,
  type ScanDetailsSearch,
  type ScanDetailsView,
  type ScanDetailsViewType,
} from './list-params';

/** The keys one control on the scan details sets; a key left out keeps its value. */
export type ScanDetailsChange = Partial<
  Pick<
    ScanDetailsParams,
    | 'limit'
    | 'offset'
    | 'query'
    | 'componentType'
    | 'isDependency'
    | 'isAiComponent'
    | 'aiArtifactClass'
    | 'aiConfidence'
    | 'ordering'
    | 'reachability'
  >
> & {
  viewType?: ScanDetailsViewType;
  /** `tab` in the address: a view, or `null` to drop the key. */
  addressTab?: ScanDetailsView | null;
};

/**
 * The address after a change to the scan details.
 *
 * The view type written is the one the SBOM tab goes back to, so a forced list
 * (insights, AI-BOM) does not overwrite the tree the user was on.
 *
 * @param params - What the page shows now.
 * @param change - What the control sets.
 */
export function changedScanDetailsSearch(
  params: ScanDetailsParams,
  change: ScanDetailsChange
): ScanDetailsSearch {
  const next = {
    ...params,
    /* "false" is what an absent key reads as, so it is written only by the controls that set it. */
    isAiComponent: params.isAiComponent === 'true' ? params.isAiComponent : undefined,
    viewType: params.sbomViewType,
    view: undefined,
    ...change,
  };

  const addressTab = change.addressTab === undefined ? params.addressTab : change.addressTab;

  return { ...scanDetailsSearch(next), ...(addressTab && { tab: addressTab }) };
}

/**
 * The Insights / Complete switch: the view, with the search, type, dependency,
 * reachability and offset cleared. Insights is written with no `tab` only when
 * that is what the scan opened on; otherwise it has to be named.
 */
export function viewTabChange(
  view: ScanDetailsView,
  { opensOnInsights }: Pick<ScanDetailsParams, 'opensOnInsights'>
): ScanDetailsChange {
  const insightsTab = opensOnInsights ? null : 'insights';

  return {
    addressTab: view === 'complete' ? 'complete' : insightsTab,
    query: '',
    componentType: -1,
    isDependency: null,
    reachability: null,
    offset: 0,
  };
}

/** The SBOM / AI-BOM tabs: every filter, the ordering and the offset are cleared. */
export const bomTabChange = (tab: 'sbom' | 'aibom'): ScanDetailsChange => ({
  isAiComponent: tab === 'aibom' ? 'true' : 'false',
  query: '',
  aiArtifactClass: null,
  aiConfidence: null,
  componentType: -1,
  isDependency: null,
  reachability: null,
  ordering: null,
  offset: 0,
});

/** The tree button: the search and the type, dependency and AI filters are cleared; the offset stays. */
export const treeViewChange = (): ScanDetailsChange => ({
  viewType: 'tree',
  componentType: -1,
  isDependency: null,
  isAiComponent: 'false',
  query: '',
});

/** The list button changes the view type alone. */
export const listViewChange = (): ScanDetailsChange => ({ viewType: 'list' });
