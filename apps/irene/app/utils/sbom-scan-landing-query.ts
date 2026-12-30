/** The scan-details controller defaults, passed so Ember does not restore the scan's last tab and filters. */
export const SBOM_SCAN_LANDING_QUERY = {
  tab: null,
  view_type: 'tree',
  component_query: '',
  component_type: -1,
  component_offset: 0,
  is_dependency: null,
  is_ai_component: null,
  ai_artifact_class: null,
  ai_confidence: null,
  ordering: null,
  reachability: null,
} as const;
