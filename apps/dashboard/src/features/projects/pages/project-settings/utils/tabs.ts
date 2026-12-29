import { akMT } from '@irene/translations/intl';

import {
  projectSettingsPath,
  type ProjectSettingsTab,
} from '@/features/projects/pages/project-settings/utils/navigation';

/**
 * One tab of the settings screen, as the strip draws it.
 *
 * @interface ProjectSettingsTabItem
 * @property {ProjectSettingsTab} id - Which tab it is, and the value the strip reports when it is chosen.
 * @property {string} label - What it is called, in the account's language.
 * @property {string} path - Where it goes, as the host spells the address.
 */
export interface ProjectSettingsTabItem {
  id: ProjectSettingsTab;
  label: string;
  path: string;
}

/*
  Each tab's label, read at call time so the strip follows the account's
  language. Spelled as its own literal id, which is what the extractor and the
  lint rule read.
*/
const TAB_LABEL_BY_TAB: Record<ProjectSettingsTab, () => string> = {
  general: () => akMT('generalSettings'),
  analysis: () => akMT('analysisSettings'),
  integrations: () => akMT('integration'),
  'dast-automation': () => akMT('dastAutomation.title'),
};

/**
 * Builds the tabs one project's settings screen offers.
 *
 * DAST automation is offered only to a deployment that is not an enterprise
 * one and to an organization the automation upsell is not withheld from, which
 * is the pair of conditions the host's own strip applies.
 *
 * @param projectId - The project the tabs address.
 * @param gates.isEnterprise - Whether this is an enterprise deployment.
 * @param gates.hidesDastUpsell - Whether the organization is withheld the DAST automation upsell.
 * @returns The tabs in the order the host draws them.
 */
export function buildProjectSettingsTabs(
  projectId: number | string,
  gates: { isEnterprise: boolean; hidesDastUpsell: boolean }
): ProjectSettingsTabItem[] {
  const offeredTabs: ProjectSettingsTab[] = ['general', 'analysis', 'integrations'];

  if (!gates.isEnterprise && !gates.hidesDastUpsell) {
    offeredTabs.push('dast-automation');
  }

  return offeredTabs.map((id) => ({
    id,
    label: TAB_LABEL_BY_TAB[id](),
    path: projectSettingsPath(projectId, id),
  }));
}
