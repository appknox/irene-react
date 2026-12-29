import { describe, expect, it } from 'vitest';

import {
  dastScenarioPath,
  getProjectSettingsTab,
  getSiblingRoutes,
  HOST_ROUTE_BY_TAB,
  ORGANIZATION_INTEGRATIONS_PATH,
  organizationTeamsPath,
  projectSettingsPath,
} from '@/features/projects/pages/project-settings/utils/navigation';

describe('projectSettingsPath', () => {
  it('addresses the general tab as the settings route itself', () => {
    expect(projectSettingsPath(12, 'general')).toBe('/dashboard/project/12/settings');
  });

  it('addresses every other tab as a segment under it', () => {
    expect(projectSettingsPath(12, 'analysis')).toBe('/dashboard/project/12/settings/analysis');

    expect(projectSettingsPath(12, 'dast-automation')).toBe(
      '/dashboard/project/12/settings/dast-automation'
    );
  });
});

describe('getProjectSettingsTab', () => {
  it('reads the tab an address names', () => {
    expect(getProjectSettingsTab('/dashboard/project/12/settings/integrations')).toBe(
      'integrations'
    );
  });

  it('reads the settings route itself as the general tab', () => {
    expect(getProjectSettingsTab('/dashboard/project/12/settings')).toBe('general');
  });

  it('ignores a trailing slash', () => {
    expect(getProjectSettingsTab('/dashboard/project/12/settings/analysis/')).toBe('analysis');
  });

  it('falls back to the general tab for an address it does not know', () => {
    expect(getProjectSettingsTab('/dashboard/project/12/settings/nowhere')).toBe('general');
  });
});

describe('getSiblingRoutes', () => {
  it('names the tabs the host counts as beside the general tab', () => {
    expect(getSiblingRoutes('general')).toEqual([
      'authenticated.dashboard.project.settings.analysis',
      'authenticated.dashboard.project.settings.integrations',
      'authenticated.dashboard.project.settings.dast-automation',
    ]);
  });

  it('counts two tabs as beside each other when either one names the other', () => {
    expect(getSiblingRoutes('integrations')).toHaveLength(3);
    expect(getSiblingRoutes('analysis')).toHaveLength(3);
  });

  it('names every other tab, so no move between tabs adds a step to the trail', () => {
    for (const tab of ['general', 'analysis', 'integrations', 'dast-automation'] as const) {
      expect(getSiblingRoutes(tab)).toHaveLength(3);
      expect(getSiblingRoutes(tab)).not.toContain(HOST_ROUTE_BY_TAB[tab]);
    }
  });
});

describe('organizationTeamsPath', () => {
  it('narrows the organization team list to one team', () => {
    expect(organizationTeamsPath('Platform')).toBe(
      '/dashboard/organization/teams?team_query=Platform'
    );
  });

  it('encodes a name that would otherwise break the query', () => {
    expect(organizationTeamsPath('R&D team')).toBe(
      '/dashboard/organization/teams?team_query=R%26D%20team'
    );
  });
});

describe('dastScenarioPath', () => {
  it('addresses a first-generation scenario under its own segment', () => {
    expect(dastScenarioPath(12, 90, 'v1')).toBe(
      '/dashboard/project/12/settings/dast-automation-scenario/90'
    );
  });

  it('addresses a second-generation scenario under its own segment', () => {
    expect(dastScenarioPath(12, 90, 'v2')).toBe(
      '/dashboard/project/12/settings/dast-automation-scenario-v2/90'
    );
  });
});

describe('ORGANIZATION_INTEGRATIONS_PATH', () => {
  it('names where an organization connects the services a project reports to', () => {
    expect(ORGANIZATION_INTEGRATIONS_PATH).toBe('/dashboard/organization/settings/integrations');
  });
});
