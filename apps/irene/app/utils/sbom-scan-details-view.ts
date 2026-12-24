/*
  What the SBOM scan details are narrowed to, as the controller's query params hold it. The
  React screen writes the same names into the address, so they are read back from there.
*/

/** The controller's query params, each at the value an address that leaves it out stands for. */
export const SCAN_DETAILS_DEFAULT_VIEW = {
  component_limit: 25,
  component_offset: 0,
  component_query: '',
  is_dependency: null as string | null,
  component_type: -1 as number | string,
  view_type: 'tree',
  is_ai_component: null as string | null,
  ai_artifact_class: null as string | null,
  ai_confidence: null as string | null,
  ordering: null as string | null,
  reachability: null as string | null,
  tab: null as string | null,
};

/**
 * The view an address asks for, in the types the controller declares: the page
 * size and offset are numbers, every other key is text.
 *
 * A text is kept exactly as the address holds it, quotes included. The React
 * router quotes a text that reads as JSON, such as `"1.10"` or `"null"`, and a
 * link irene writes has to carry the quotes for React to read the same text.
 *
 * @param search - The address's query string.
 * @returns A value for every query param, the default where the address has none.
 */
export function scanDetailsViewFromAddress(
  search: string
): typeof SCAN_DETAILS_DEFAULT_VIEW {
  const params = new URLSearchParams(search);

  const text = <T>(key: string, fallback: T): string | T =>
    params.get(key) ?? fallback;

  /* React writes a number bare. */
  const number = (key: string, fallback: number) => {
    const value = params.get(key);
    const parsed = Number(value);

    return value && Number.isFinite(parsed) ? parsed : fallback;
  };

  const defaults = SCAN_DETAILS_DEFAULT_VIEW;

  return {
    component_limit: number('component_limit', defaults.component_limit),
    component_offset: number('component_offset', defaults.component_offset),
    component_query: text('component_query', defaults.component_query),
    is_dependency: text('is_dependency', defaults.is_dependency),
    component_type: text('component_type', defaults.component_type),
    view_type: text('view_type', defaults.view_type),
    is_ai_component: text('is_ai_component', defaults.is_ai_component),
    ai_artifact_class: text('ai_artifact_class', defaults.ai_artifact_class),
    ai_confidence: text('ai_confidence', defaults.ai_confidence),
    ordering: text('ordering', defaults.ordering),
    reachability: text('reachability', defaults.reachability),
    tab: text('tab', defaults.tab),
  };
}

/**
 * The query params a link to a scan's view carries, which are those not at their default.
 *
 * @param view - The view, as the controller holds it.
 * @returns The query params.
 */
export function scanDetailsQueryOf(
  view: typeof SCAN_DETAILS_DEFAULT_VIEW
): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(SCAN_DETAILS_DEFAULT_VIEW)
      .map(([key, fallback]) => [key, Reflect.get(view, key), fallback])
      .filter(([, value, fallback]) => String(value) !== String(fallback))
      .map(([key, value]) => [key, value])
  );
}
