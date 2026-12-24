import { ENUMS_DISPLAY } from '@irene/enums';
import { hasReachability, isReachabilityCompleted } from '@/relations/sbom/file';

import type {
  SbomComponentListQuery,
  SbomFile,
  SbomInventoryListParams,
  SbomProjectListParams,
} from '@irene/api/services/sbom';

/** The page sizes every SBOM list offers. */
export const SBOM_PAGE_SIZES = [10, 25, 50];

/** How long a search box waits after the last key before it asks. */
export const SBOM_SEARCH_DEBOUNCE_MS = 500;

/** The component inventory asks for nothing below this many characters. */
export const INVENTORY_MIN_SEARCH_LENGTH = 3;

/** The roots the dependency tree loads at a time, and the children it loads under one. */
export const TREE_ROOT_PAGE_SIZE = 25;
export const TREE_CHILD_PAGE_SIZE = 15;

type SearchValue = string | number | boolean | null | undefined;

/*
  Every key is optional: a filter that has been cleared is left out of the
  address rather than written back as its default. The names are the Ember
  query parameters, so a link works in either app.
*/
export interface AppsSearchInput {
  app_limit?: SearchValue;
  app_offset?: SearchValue;
  app_query?: SearchValue;
  app_platform?: SearchValue;
}

/** The apps list's address as `appsSearch` writes it, which is what a typed route accepts. */
export interface AppsSearch {
  app_limit?: number;
  app_offset?: number;
  app_query?: string;
  app_platform?: number;
}

export interface AppScansSearch {
  scan_limit?: SearchValue;
  scan_offset?: SearchValue;
}

export interface InventorySearch {
  component_limit?: SearchValue;
  component_offset?: SearchValue;
  component_query?: SearchValue;
  component_type?: SearchValue;
}

export interface ScanDetailsSearch extends InventorySearch {
  is_dependency?: SearchValue;
  view_type?: SearchValue;
  is_ai_component?: SearchValue;
  ai_artifact_class?: SearchValue;
  ai_confidence?: SearchValue;
  ordering?: SearchValue;
  reachability?: SearchValue;
  tab?: SearchValue;
}

const COMPONENT_TYPE_NAMES: Record<number, string | undefined> =
  ENUMS_DISPLAY.SBOM_COMPONENT_TYPE_NAMES;

/** A number from an address: the router may hand over text or a number. */
const readNumber = (value: SearchValue, fallback: number) => {
  // Only an absent key takes the default; an empty one is Number('') = 0, as in irene.
  if (value === null || value === undefined) {
    return fallback;
  }

  const parsed = Number(value);

  return Number.isFinite(parsed) ? parsed : fallback;
};

const readText = (value: SearchValue) =>
  value === null || value === undefined ? '' : String(value);

/** Text, or `null` for a key the address leaves out or leaves empty. */
const readOptionalText = (value: SearchValue) => readText(value) || null;

/** Keeps only the keys that hold a value, so a cleared filter leaves the address. */
const withoutBlanks = <T extends Record<string, SearchValue>>(search: T) =>
  Object.fromEntries(
    Object.entries(search).filter(
      ([, value]) => value !== null && value !== undefined && value !== ''
    )
  );

export interface AppsParams {
  limit: number;
  offset: number;
  query: string;
  /** -1 is every platform. */
  platform: number;
}

/** The apps list as the address names it: limit 10, offset 0, every platform. */
export const readAppsParams = (search: AppsSearchInput): AppsParams => ({
  limit: readNumber(search.app_limit, 10),
  offset: readNumber(search.app_offset, 0),
  query: readText(search.app_query),
  platform: readNumber(search.app_platform, -1),
});

/** The address of an apps list; a cleared search and "every platform" are left out. */
export const appsSearch = (params: Partial<AppsParams>): AppsSearch => ({
  ...(params.limit !== undefined && { app_limit: params.limit }),
  ...(params.offset !== undefined && { app_offset: params.offset }),
  ...(params.query && { app_query: params.query }),
  ...(params.platform !== undefined && params.platform >= 0 && { app_platform: params.platform }),
});

/** What the apps request is sent as. */
export const appsListParams = (params: AppsParams): SbomProjectListParams => ({
  limit: params.limit,
  offset: params.offset,
  q: params.query,
  platform: params.platform,
});

export interface AppScansParams {
  limit: number;
  offset: number;
}

/** The past analyses of an app as the address names them: limit 10, offset 0. */
export const readAppScansParams = (search: AppScansSearch): AppScansParams => ({
  limit: readNumber(search.scan_limit, 10),
  offset: readNumber(search.scan_offset, 0),
});

export const appScansSearch = (params: Partial<AppScansParams>): AppScansSearch =>
  withoutBlanks({
    scan_limit: params.limit,
    scan_offset: params.offset,
  });

export interface InventoryParams {
  limit: number;
  offset: number;
  query: string;
  /** A component type name such as `library`; empty is every type. */
  componentType: string;
}

/** The component inventory as the address names it: limit 50, offset 0, every type. */
export const readInventoryParams = (search: InventorySearch): InventoryParams => ({
  limit: readNumber(search.component_limit, 50),
  offset: readNumber(search.component_offset, 0),
  query: readText(search.component_query),
  componentType: readText(search.component_type),
});

export const inventorySearch = (params: Partial<InventoryParams>): InventorySearch =>
  withoutBlanks({
    component_limit: params.limit,
    component_offset: params.offset,
    component_query: params.query,
    component_type: params.componentType,
  });

/** What the inventory request is sent as. */
export const inventoryListParams = (params: InventoryParams): SbomInventoryListParams => ({
  limit: params.limit,
  offset: params.offset,
  q: params.query,
  ...(params.componentType ? { component_type: params.componentType } : {}),
});

export type ScanDetailsView = 'insights' | 'complete';
export type ScanDetailsViewType = 'tree' | 'list';

export interface ScanDetailsParams {
  limit: number;
  offset: number;
  query: string;
  /** An `SBOM_COMPONENT_TYPE` value; -1 is every type. */
  componentType: number;
  /** `'true'` or `'false'`; `null` is both. */
  isDependency: string | null;
  /** The AI-BOM tab filters on `'true'`, the SBOM tab on `'false'`. */
  isAiComponent: 'true' | 'false';
  aiArtifactClass: string | null;
  aiConfidence: string | null;
  ordering: string | null;
  reachability: string | null;
  /** Insights lists the components with a reachability finding; complete lists them all. */
  view: ScanDetailsView;
  /** Whether an address without `tab` is the insights view, for as long as this scan is open. */
  opensOnInsights: boolean;
  /** The view the address asks for by `tab`, which a change keeps as it is. */
  addressTab: ScanDetailsView | null;
  tab: 'sbom' | 'aibom';
  /** What the list is shown as, after the forced cases below. */
  viewType: ScanDetailsViewType;
  /** What the SBOM tab goes back to when the user leaves a forced list. */
  sbomViewType: ScanDetailsViewType;
  /** Insights on the SBOM tab asks only for the components that have a reachability finding. */
  onlyReachable: boolean;
  /** `?tab=complete` on a scan with no reachability: the page drops it from the address. */
  hasStaleCompleteTab: boolean;
}

/**
 * The scan details as the address and the scan name them.
 *
 * An outdated file has no tab bar, so it stays on the SBOM tab as a list. The
 * insights view and the AI-BOM tab are lists too. `?tab=complete` is the full
 * SBOM and `?tab=insights` is insights, whatever the reachability has reached.
 *
 * @param search - The address's search.
 * @param file - The scan on screen.
 * @param opensOnInsights - The view of an address without `tab`; by default,
 *   insights when this `file`'s reachability has completed.
 */
export function readScanDetailsParams(
  search: ScanDetailsSearch,
  file: Pick<SbomFile, 'isOutdated' | 'reachabilityStatus'>,
  opensOnInsights = isReachabilityCompleted(file)
): ScanDetailsParams {
  const isNotOutdated = !file.isOutdated;
  const tab = readOptionalText(search.tab);

  const isAiComponent =
    isNotOutdated && readText(search.is_ai_component) === 'true' ? 'true' : 'false';

  const addressTab = tab === 'complete' || tab === 'insights' ? tab : null;

  const asksInsights = addressTab === null ? opensOnInsights : addressTab === 'insights';
  const view: ScanDetailsView = asksInsights && hasReachability(file) ? 'insights' : 'complete';

  // Anything but "tree" is read as the list, since irene's request treats every other value so.
  const sbomViewType: ScanDetailsViewType =
    isNotOutdated && (search.view_type ?? 'tree') === 'tree' ? 'tree' : 'list';

  const isForcedList = view === 'insights' || isAiComponent === 'true' || file.isOutdated;

  return {
    limit: readNumber(search.component_limit, 25),
    offset: readNumber(search.component_offset, 0),
    query: readText(search.component_query),
    componentType: readNumber(search.component_type, -1),
    isDependency: readOptionalText(search.is_dependency),
    isAiComponent,
    aiArtifactClass: readOptionalText(search.ai_artifact_class),
    aiConfidence: readOptionalText(search.ai_confidence),
    ordering: readOptionalText(search.ordering),
    reachability: readOptionalText(search.reachability),
    view,
    opensOnInsights,
    addressTab,
    tab: isAiComponent === 'true' ? 'aibom' : 'sbom',
    viewType: isForcedList ? 'list' : sbomViewType,
    sbomViewType,
    onlyReachable: view === 'insights' && isAiComponent === 'false',
    hasStaleCompleteTab: tab === 'complete' && !hasReachability(file),
  };
}

/** `'true'` or `'false'` as the boolean it names; nothing stays nothing. */
const asBoolean = (value: string | null | undefined) =>
  value === null || value === undefined ? null : value === 'true';

/**
 * The address of a scan's details. A cleared filter, "every type" and the
 * insights view (no `tab`) are left out.
 */
export const scanDetailsSearch = (
  params: Partial<
    Omit<
      ScanDetailsParams,
      | 'view'
      | 'opensOnInsights'
      | 'addressTab'
      | 'tab'
      | 'viewType'
      | 'sbomViewType'
      | 'onlyReachable'
      | 'hasStaleCompleteTab'
    >
  > & { view?: ScanDetailsView; viewType?: ScanDetailsViewType }
): ScanDetailsSearch =>
  withoutBlanks({
    component_limit: params.limit,
    component_offset: params.offset,
    component_query: params.query,
    component_type:
      params.componentType !== undefined && params.componentType > -1 ? params.componentType : null,
    /* Booleans, so the router does not quote them in an address Ember also reads. */
    is_dependency: asBoolean(params.isDependency),
    view_type: params.viewType,
    is_ai_component: asBoolean(params.isAiComponent),
    ai_artifact_class: params.aiArtifactClass,
    ai_confidence: params.aiConfidence,
    ordering: params.ordering,
    reachability: params.reachability,
    tab: params.view === 'complete' ? 'complete' : null,
  });

/** Whether the search or the type, dependency or reachability filter narrows the list. */
export const isScanListFiltered = (params: ScanDetailsParams) =>
  params.query.trim() !== '' ||
  params.isDependency !== null ||
  params.componentType > -1 ||
  params.reachability !== null;

/**
 * Whether the search or the AI type narrows the AI-BOM list. The SBOM tab's
 * filters an address may still carry are sent with the request, as irene sends
 * them, but do not count.
 */
export const isAiBomListFiltered = (params: ScanDetailsParams) =>
  params.query.trim() !== '' || params.aiArtifactClass !== null;

/**
 * What the scan's component request is sent as. The tree asks for the roots
 * alone; a list sends whichever filters are set and drops the rest.
 */
export function scanDetailsComponentQuery(params: ScanDetailsParams): SbomComponentListQuery {
  const page = { limit: params.limit, offset: params.offset };

  if (params.viewType === 'tree') {
    return { ...page, type: 1 };
  }

  const query = params.query.trim();

  return {
    ...page,
    ...(query ? { q: query } : {}),
    ...(params.isDependency !== null ? { is_dependency: params.isDependency === 'true' } : {}),
    ...(params.componentType > -1
      ? { component_type: COMPONENT_TYPE_NAMES[params.componentType] }
      : {}),
    is_ai_component: params.isAiComponent === 'true',
    ...(params.aiArtifactClass ? { ai_artifact_class: params.aiArtifactClass } : {}),
    ...(params.aiConfidence ? { ai_confidence: params.aiConfidence } : {}),
    ...(params.ordering ? { ordering: params.ordering } : {}),
    ...(params.reachability ? { reachability: params.reachability } : {}),
    ...(params.onlyReachable ? { has_reachability: true } : {}),
  };
}
