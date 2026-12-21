/**
 * The finding counts of one file, by severity.
 *
 * The record is keyed by `file` rather than by an id of its own.
 * `risk_count_unknown` counts findings that were not tested, which a screen
 * shows only where the project asks for unknown analysis, and
 * `overridden_passed_risk_count` counts findings passed by hand.
 */
export interface ApiFileRisk {
  file: number;
  rating: number;
  risk_count_critical: number;
  risk_count_high: number;
  risk_count_medium: number;
  risk_count_low: number;
  risk_count_passed: number;
  risk_count_unknown: number;
  overridden_passed_risk_count: number;
}

/**
 * How exploitable one file's findings are, counted by likelihood.
 *
 * KnoxIQ grades each finding by how likely it is to be exploited, which is a
 * separate reading from its severity. The record's `id` is the file's own, and
 * the server sends it under that id when a grading changes the counts.
 */
export interface ApiFileExploitability {
  id: number;
  exploitability_count_high: number;
  exploitability_count_medium: number;
  exploitability_count_low: number;
  exploitability_count_passed: number;
  exploitability_count_unknown: number;
}
