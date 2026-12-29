import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import {
  DastAutomationEndpoints,
  DastAutomationService,
} from '@irene/api/services/dast-automation';

import {
  buildAutomationPreference,
  buildAvailableDevice,
  buildDevicePreference,
  buildScanParameter,
  buildScanParameterGroup,
  buildScanWindowPreference,
  buildScenario,
  buildScenarioDetail,
  buildScenarioRole,
  buildScenarioStep,
} from '@tests/factories';

import { buildAPITestURL, server } from '@tests/server';

const PROFILE_ID = 11;
const PROJECT_ID = 42;

/** What the server sends for a list endpoint. */
const page = <T>(results: T[]) => ({
  count: results.length,
  next: null,
  previous: null,
  results,
});

/** Captures the body msw received, so assertions can read what was sent. */
function recordBody(
  method: 'post' | 'put' | 'patch' | 'delete',
  url: string,
  respond: () => Response
) {
  const seen: { body: unknown } = { body: undefined };

  server.use(
    http[method](url, async ({ request }) => {
      seen.body = method === 'delete' ? null : await request.json();

      return respond();
    })
  );

  return seen;
}

describe('DastAutomationService preferences', () => {
  it('reads whether scheduled scans are on', async () => {
    const preference = buildAutomationPreference({ dynamic_scan_automation_enabled: true });

    server.use(
      http.get(buildAPITestURL(DastAutomationEndpoints.automationPreference(PROFILE_ID)), () =>
        HttpResponse.json(preference)
      )
    );

    await expect(DastAutomationService.getAutomationPreference(PROFILE_ID)).resolves.toEqual(
      preference
    );
  });

  it('sends the new state when scheduled scans are turned on', async () => {
    const preference = buildAutomationPreference({ dynamic_scan_automation_enabled: true });

    const seen = recordBody(
      'put',
      buildAPITestURL(DastAutomationEndpoints.automationPreference(PROFILE_ID)),
      () => HttpResponse.json(preference)
    );

    await DastAutomationService.updateAutomationPreference(PROFILE_ID, true);

    expect(seen.body).toEqual({ dynamic_scan_automation_enabled: true });
  });

  it('reads the hours a scheduled scan may start in', async () => {
    const window = buildScanWindowPreference({
      scan_window_type: 'specific_time',
      scan_window_start_at: '09:00',
      scan_window_end_before: '18:00',
      scan_window_timezone: 'Europe/London',
    });

    server.use(
      http.get(buildAPITestURL(DastAutomationEndpoints.scanWindowPreference(PROFILE_ID)), () =>
        HttpResponse.json(window)
      )
    );

    await expect(DastAutomationService.getScanWindowPreference(PROFILE_ID)).resolves.toEqual(
      window
    );
  });

  it('sends the whole window when it is saved', async () => {
    const window = buildScanWindowPreference({ scan_window_type: 'anytime' });

    const seen = recordBody(
      'put',
      buildAPITestURL(DastAutomationEndpoints.scanWindowPreference(PROFILE_ID)),
      () => HttpResponse.json(window)
    );

    await DastAutomationService.updateScanWindowPreference(PROFILE_ID, window);

    expect(seen.body).toEqual(window);
  });

  it('reads which device a scheduled scan asks for', async () => {
    const preference = buildDevicePreference({ ds_automated_device_type: 1 });

    server.use(
      http.get(buildAPITestURL(DastAutomationEndpoints.devicePreference(PROFILE_ID)), () =>
        HttpResponse.json(preference)
      )
    );

    await expect(DastAutomationService.getDevicePreference(PROFILE_ID)).resolves.toEqual(
      preference
    );
  });

  it('sends the whole device preference when it is saved', async () => {
    const preference = buildDevicePreference({ ds_automated_platform_version_min: '13.0' });

    const seen = recordBody(
      'put',
      buildAPITestURL(DastAutomationEndpoints.devicePreference(PROFILE_ID)),
      () => HttpResponse.json(preference)
    );

    await DastAutomationService.updateDevicePreference(PROFILE_ID, preference);

    expect(seen.body).toEqual(preference);
  });

  it('reads the devices a scheduled scan could run on', async () => {
    const device = buildAvailableDevice({ platform_version: '14.0' });

    server.use(
      http.get(buildAPITestURL(DastAutomationEndpoints.availableDevices(PROJECT_ID)), () =>
        HttpResponse.json(page([device]))
      )
    );

    const devices = await DastAutomationService.getAvailableDevices(PROJECT_ID);

    expect(devices.items).toEqual([device]);
  });
});

describe('DastAutomationService first-generation scenarios', () => {
  it('reads the scenarios a project holds', async () => {
    const group = buildScanParameterGroup();

    server.use(
      http.get(buildAPITestURL(DastAutomationEndpoints.scanParameterGroups(PROJECT_ID)), () =>
        HttpResponse.json(page([group]))
      )
    );

    const groups = await DastAutomationService.getScanParameterGroups(PROJECT_ID);

    expect(groups.items).toEqual([group]);
  });

  it('sends the name and description when one is added', async () => {
    const group = buildScanParameterGroup({ name: 'Checkout', description: 'Pays once' });

    const seen = recordBody(
      'post',
      buildAPITestURL(DastAutomationEndpoints.scanParameterGroups(PROJECT_ID)),
      () => HttpResponse.json(group)
    );

    await DastAutomationService.createScanParameterGroup(PROJECT_ID, {
      name: group.name,
      description: group.description,
    });

    expect(seen.body).toEqual({ name: group.name, description: group.description });
  });

  it('sends the new state when one is turned off', async () => {
    const group = buildScanParameterGroup({ is_active: false });

    const seen = recordBody(
      'put',
      buildAPITestURL(DastAutomationEndpoints.scanParameterGroup(PROJECT_ID, group.id)),
      () => HttpResponse.json(group)
    );

    await DastAutomationService.updateScanParameterGroup(PROJECT_ID, group.id, {
      name: group.name,
      description: group.description,
      is_active: false,
    });

    expect(seen.body).toMatchObject({ is_active: false });
  });

  it('removes one scenario', async () => {
    const group = buildScanParameterGroup();

    server.use(
      http.delete(
        buildAPITestURL(DastAutomationEndpoints.scanParameterGroup(PROJECT_ID, group.id)),
        () => new HttpResponse(null, { status: 204 })
      )
    );

    await expect(
      DastAutomationService.deleteScanParameterGroup(PROJECT_ID, group.id)
    ).resolves.toBeDefined();
  });
});

describe('DastAutomationService second-generation scenarios', () => {
  it('reads the scenarios a project holds', async () => {
    const scenario = buildScenario();

    server.use(
      http.get(buildAPITestURL(DastAutomationEndpoints.scenarios(PROJECT_ID)), () =>
        HttpResponse.json(page([scenario]))
      )
    );

    const scenarios = await DastAutomationService.getScenarios(PROJECT_ID);

    expect(scenarios.items).toEqual([scenario]);
  });

  it('sends the name when one is added', async () => {
    const scenario = buildScenario({ name: 'Sign in' });

    const seen = recordBody(
      'post',
      buildAPITestURL(DastAutomationEndpoints.scenarios(PROJECT_ID)),
      () => HttpResponse.json(scenario)
    );

    await DastAutomationService.createScenario(PROJECT_ID, { name: scenario.name });

    expect(seen.body).toEqual({ name: scenario.name });
  });

  it('sends the new state when one is turned off', async () => {
    const scenario = buildScenario({ is_active: false });

    const seen = recordBody(
      'put',
      buildAPITestURL(DastAutomationEndpoints.scenario(PROJECT_ID, scenario.id)),
      () => HttpResponse.json(scenario)
    );

    await DastAutomationService.updateScenario(PROJECT_ID, scenario.id, {
      name: scenario.name,
      is_active: false,
    });

    expect(seen.body).toMatchObject({ is_active: false });
  });

  it('removes one scenario', async () => {
    const scenario = buildScenario();

    server.use(
      http.delete(
        buildAPITestURL(DastAutomationEndpoints.scenario(PROJECT_ID, scenario.id)),
        () => new HttpResponse(null, { status: 204 })
      )
    );

    await expect(
      DastAutomationService.deleteScenario(PROJECT_ID, scenario.id)
    ).resolves.toBeDefined();
  });
});

describe('DastAutomationService feature request', () => {
  it('asks to be sold scheduled dynamic scans', async () => {
    const seen = recordBody(
      'post',
      buildAPITestURL(DastAutomationEndpoints.automatedDastFeatureRequest()),
      () => new HttpResponse(null, { status: 201 })
    );

    await DastAutomationService.requestAutomatedDast();

    expect(seen.body).toEqual({});
  });
});

describe('DastAutomationService scan parameters', () => {
  const GROUP_ID = 5;

  it('reads one scenario without naming its project', async () => {
    const group = buildScanParameterGroup({ id: GROUP_ID });

    server.use(
      http.get(buildAPITestURL(DastAutomationEndpoints.scanParameterGroupById(GROUP_ID)), () =>
        HttpResponse.json(group)
      )
    );

    await expect(DastAutomationService.getScanParameterGroup(GROUP_ID)).resolves.toEqual(group);
  });

  it('reads the parameters one scenario holds', async () => {
    const parameter = buildScanParameter();

    server.use(
      http.get(buildAPITestURL(DastAutomationEndpoints.scanParameters(GROUP_ID)), () =>
        HttpResponse.json(page([parameter]))
      )
    );

    const parameters = await DastAutomationService.getScanParameters(GROUP_ID);

    expect(parameters.items).toEqual([parameter]);
  });

  it('sends the name and value when a parameter is added', async () => {
    const parameter = buildScanParameter({ name: 'username', value: 'tester' });

    const seen = recordBody(
      'post',
      buildAPITestURL(DastAutomationEndpoints.scanParameters(GROUP_ID)),
      () => HttpResponse.json(parameter)
    );

    await DastAutomationService.createScanParameter(GROUP_ID, {
      name: parameter.name,
      value: parameter.value,
    });

    expect(seen.body).toEqual({ name: 'username', value: 'tester' });
  });

  it('sends the whole parameter when one is masked', async () => {
    const parameter = buildScanParameter({ name: 'password', value: 'secret' });

    const seen = recordBody(
      'put',
      buildAPITestURL(DastAutomationEndpoints.scanParameter(GROUP_ID, parameter.id)),
      () => HttpResponse.json(parameter)
    );

    await DastAutomationService.updateScanParameter(GROUP_ID, parameter.id, {
      name: parameter.name,
      value: parameter.value,
      is_secure: true,
    });

    expect(seen.body).toMatchObject({ is_secure: true });
  });

  it('removes one parameter', async () => {
    const parameter = buildScanParameter();

    server.use(
      http.delete(
        buildAPITestURL(DastAutomationEndpoints.scanParameter(GROUP_ID, parameter.id)),
        () => new HttpResponse(null, { status: 204 })
      )
    );

    await expect(
      DastAutomationService.deleteScanParameter(GROUP_ID, parameter.id)
    ).resolves.toBeDefined();
  });
});

describe('DastAutomationService recorded scenarios', () => {
  const SCENARIO_ID = 5;
  const ROLE_ID = 3;

  it('reads one scenario with its roles and steps', async () => {
    const detail = buildScenarioDetail({
      id: SCENARIO_ID,
      roles: [buildScenarioRole({ id: ROLE_ID })],
      steps: [buildScenarioStep()],
    });

    server.use(
      http.get(buildAPITestURL(DastAutomationEndpoints.scenario(PROJECT_ID, SCENARIO_ID)), () =>
        HttpResponse.json(detail)
      )
    );

    await expect(DastAutomationService.getScenarioDetail(PROJECT_ID, SCENARIO_ID)).resolves.toEqual(
      detail
    );
  });

  it('sends every name when roles are added at once', async () => {
    const seen = recordBody(
      'post',
      buildAPITestURL(DastAutomationEndpoints.scenarioRolesBulkCreate(PROJECT_ID, SCENARIO_ID)),
      () => HttpResponse.json([buildScenarioRole({ id: ROLE_ID, name: 'Admin' })])
    );

    await DastAutomationService.bulkCreateScenarioRoles(PROJECT_ID, SCENARIO_ID, ['Admin']);

    expect(seen.body).toEqual({ roles: [{ name: 'Admin' }] });
  });

  it('sends the new name when a role is renamed', async () => {
    const seen = recordBody(
      'put',
      buildAPITestURL(DastAutomationEndpoints.scenarioRole(PROJECT_ID, SCENARIO_ID, ROLE_ID)),
      () => HttpResponse.json(buildScenarioRole({ id: ROLE_ID, name: 'Owner' }))
    );

    await DastAutomationService.updateScenarioRole(PROJECT_ID, SCENARIO_ID, ROLE_ID, 'Owner');

    expect(seen.body).toEqual({ name: 'Owner' });
  });

  it('removes one role', async () => {
    server.use(
      http.delete(
        buildAPITestURL(DastAutomationEndpoints.scenarioRole(PROJECT_ID, SCENARIO_ID, ROLE_ID)),
        () => new HttpResponse(null, { status: 204 })
      )
    );

    await expect(
      DastAutomationService.deleteScenarioRole(PROJECT_ID, SCENARIO_ID, ROLE_ID)
    ).resolves.toBeDefined();
  });

  it("sends a role's steps as one list", async () => {
    const detail = buildScenarioDetail({ id: SCENARIO_ID });

    const seen = recordBody(
      'put',
      buildAPITestURL(DastAutomationEndpoints.scenarioRoleSteps(PROJECT_ID, SCENARIO_ID, ROLE_ID)),
      () => HttpResponse.json(detail)
    );

    await DastAutomationService.bulkUpdateRoleSteps(PROJECT_ID, SCENARIO_ID, ROLE_ID, [
      {
        order: 1,
        action: 0,
        identifier: 'button_login',
        value: '1',
        is_secure: false,
        metadata: {},
      },
    ]);

    expect(seen.body).toMatchObject({ steps: [{ identifier: 'button_login' }] });
  });

  it("sends a scenario's own steps as one list", async () => {
    const detail = buildScenarioDetail({ id: SCENARIO_ID });

    const seen = recordBody(
      'put',
      buildAPITestURL(DastAutomationEndpoints.scenarioSteps(PROJECT_ID, SCENARIO_ID)),
      () => HttpResponse.json(detail)
    );

    await DastAutomationService.bulkUpdateScenarioSteps(PROJECT_ID, SCENARIO_ID, [
      {
        role: null,
        order: 1,
        action: 0,
        identifier: 'button_login',
        value: '1',
        is_secure: false,
        metadata: {},
      },
    ]);

    expect(seen.body).toMatchObject({ steps: [{ role: null }] });
  });

  it('masks one saved step', async () => {
    const step = buildScenarioStep({ is_secure: true });

    const seen = recordBody(
      'patch',
      buildAPITestURL(DastAutomationEndpoints.scenarioStep(PROJECT_ID, SCENARIO_ID, step.id)),
      () => HttpResponse.json(step)
    );

    await DastAutomationService.maskScenarioStep(PROJECT_ID, SCENARIO_ID, step.id);

    expect(seen.body).toEqual({ is_secure: true });
  });
});
