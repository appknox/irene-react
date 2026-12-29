import type { ReactNode } from 'react';

/**
 * What the drawer hands the panel that confirms clearing an override.
 *
 * @interface ResetConfirmProps
 * @property {Function} onReset - Clears the override, for every upload where a screen offers that.
 * @property {Function} onCancel - Leaves the confirmation, back to the details.
 * @property {boolean} isResetting - Whether the clearing is in flight.
 * @property {boolean} isReset - Whether it has been cleared, which the panel says in its own words.
 */
export interface ResetConfirmProps {
  onReset: (allUploads?: boolean) => void;
  onCancel: () => void;
  isResetting: boolean;
  isReset: boolean;
}

/** One rule an overridden severity is applied under. */
export interface RiskOverrideCriterion {
  label: string;
  value: string;
}

/**
 * Everything the drawer draws and everything it calls, so the same drawer
 * serves a finding on a file and a vulnerability preference on a project.
 *
 * @interface RiskOverrideModel
 * @property {string} vulnerabilityName - The vulnerability the override is against.
 * @property {number | null} computedRisk - The severity shown at the top, absent where none is held.
 * @property {boolean} isOverridden - Whether a severity is already set by hand.
 * @property {number | null} risk - What the scan reported, absent where there is nothing to compare against.
 * @property {number | null} overriddenRisk - What the severity was set to.
 * @property {string | null} overriddenRiskComment - Why it was set.
 * @property {string | null} overriddenBy - Who last set it.
 * @property {string | null} overriddenOn - When it was last set.
 * @property {string | null} overrideCriteria - The rule it was set under.
 * @property {RiskOverrideCriterion[]} overrideCriteriaOptions - The rules it may be set under.
 * @property {string} ignoreVulnerabilityHelperText - What ignoring the vulnerability does.
 * @property {string} overrideSuccessMessage - What is said once a severity is saved.
 * @property {Function} renderResetConfirm - Draws the panel that confirms clearing the override, which each screen words and acts on its own way.
 * @property {boolean} canEdit - Whether this account may change the override.
 * @property {Function} saveOverride - Saves a severity, its reason and the rule it applies under.
 * @property {Function} clearOverride - Clears the override, for every upload where asked.
 */
export interface RiskOverrideModel {
  vulnerabilityName: string;
  computedRisk: number | null;
  isOverridden: boolean;
  risk: number | null;
  overriddenRisk: number | null;
  overriddenRiskComment: string | null;
  overriddenBy: string | null;
  overriddenOn: string | null;
  overrideCriteria: string | null;
  overrideCriteriaOptions: RiskOverrideCriterion[];
  ignoreVulnerabilityHelperText: string;
  overrideSuccessMessage: string;
  renderResetConfirm: (props: ResetConfirmProps) => ReactNode;
  canEdit: boolean;
  saveOverride: (risk: number, comment: string, criteria: string) => Promise<void>;
  clearOverride: (allUploads?: boolean) => Promise<void>;
}

/** Which panel of the drawer is open. */
export type RiskOverrideView = 'details' | 'form' | 'reset';

/** What the drawer has just done, which replaces the panel with a confirmation. */
export type RiskOverrideOutcome = 'none' | 'saved' | 'reset';
