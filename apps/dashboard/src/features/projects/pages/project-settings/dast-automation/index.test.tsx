import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { SCENARIO_TYPES } from '@irene/api/services/dast-automation';
import { DastAutomationEndpoints } from '@irene/api/services/dast-automation/endpoints';
import { organizationStore } from '@irene/api/stores/organization';
import { akMT } from '@irene/translations/intl';
import { akNotify } from '@irene/ui/notify';

import {
  buildAutomationPreference,
  buildAvailableDevice,
  buildDevicePreference,
  buildOrganization,
  buildOrganizationMe,
  buildProject,
  buildScanParameterGroup,
  buildScanWindowPreference,
  buildScenario,
} from '@tests/factories';

import {
  mockDastAutomation,
  mockProject,
  type DastAutomationScenario,
  type SentRequest,
} from '@tests/project-settings';

import { DastAutomationSettings } from '@/features/projects/pages/project-settings/dast-automation';
import { renderWithProviders } from '@tests/render';
import { server } from '@tests/server';

const PROJECT = buildProject({ id: 77, active_profile_id: 11 });

// jsdom draws no native picker, so the control that opens one needs the method to call.
Object.defineProperty(HTMLInputElement.prototype, 'showPicker', {
  value: () => undefined,
  configurable: true,
  writable: true,
});

/** What the organization is entitled to, and what the account may reach. */
interface Entitlements {
  automation?: boolean;
  aiDast?: boolean;
  securityPermission?: boolean;
}

/** A window narrowed to specific hours, which is what the time fields are drawn for. */
const specificWindow = () =>
  buildScanWindowPreference({
    scan_window_type: 'specific_time',
    scan_window_start_at: '09:00',
    scan_window_end_before: '18:00',
    scan_window_timezone: 'Europe/London',
  });

/** Opens the minimum OS version list, which is drawn once the project's devices land. */
const openMinVersions = async (user: ReturnType<typeof userEvent.setup>) => {
  await waitFor(async () => {
    await user.click(
      document.querySelector('[data-test-dast-automation-min-os-version]') as HTMLElement
    );

    expect(screen.getAllByRole('option').length).toBeGreaterThan(1);
  });
};

/** The last write the tab sent, which is what a save asserts on. */
const lastWrite = (sent: SentRequest[]) => sent.at(-1);

/** Selects an organization with the entitlements a test needs. */
const selectOrganization = ({
  automation = true,
  aiDast = false,
  securityPermission = false,
}: Entitlements) => {
  const organization = buildOrganization({ id: 3 });
  organization.features.dynamicscan_automation = automation;
  organization.ai_features.ai_dast = aiDast;

  organizationStore
    .getState()
    .select(organization, buildOrganizationMe({ has_security_permission: securityPermission }));
};

/** Serves the tab and draws it, returning the writes it sends. */
const open = (scenario: DastAutomationScenario = {}, entitlements: Entitlements = {}) => {
  selectOrganization(entitlements);

  const sent = mockDastAutomation(scenario);

  renderWithProviders(
    <DastAutomationSettings
      projectId={String(PROJECT.id)}
      onOpenScenario={vi.fn()}
      onOpenScenarioV2={vi.fn()}
    />
  );

  return sent;
};

beforeEach(() => {
  window.localStorage.clear();
  mockProject(PROJECT);
});

afterEach(() => {
  vi.restoreAllMocks();
  organizationStore.getState().clear();
});

describe('the DAST automation tab', () => {
  it('names the screen', async () => {
    open();

    expect(await screen.findByText(akMT('dynamicScanAutomation'))).toBeInTheDocument();
  });

  it('offers to sell the feature to an organization without it', async () => {
    open({}, { automation: false });

    expect(await screen.findByText("I'm interested")).toBeInTheDocument();
    expect(screen.queryByText(akMT('configuration'))).not.toBeInTheDocument();
  });

  it('thanks an organization that takes the offer up', async () => {
    const user = userEvent.setup();

    open({}, { automation: false });

    await user.click(await screen.findByText("I'm interested"));

    expect(
      await screen.findByText(akMT('upsellingDastAutomationWillBeContacted'))
    ).toBeInTheDocument();
  });

  it('draws the configuration when the organization has the feature', async () => {
    open();

    expect(await screen.findByText(akMT('configuration'))).toBeInTheDocument();
    expect(await screen.findByText(akMT('devicePreferences'))).toBeInTheDocument();
  });

  it('stands the sections in for the project being read, rather than the heading alone', async () => {
    open();

    expect(document.querySelector('[data-test-dast-automation-skeleton]')).not.toBeNull();

    expect(await screen.findByText(akMT('devicePreferences'))).toBeInTheDocument();
    expect(document.querySelector('[data-test-dast-automation-skeleton]')).toBeNull();
  });

  it('shows scheduling as off when the project never turned it on', async () => {
    open({
      automationPreference: buildAutomationPreference({ dynamic_scan_automation_enabled: false }),
    });

    const toggle = await screen.findByRole('switch', { name: /Enable Automation/i });

    expect(toggle).not.toBeChecked();
  });

  it('turns scheduling on', async () => {
    const user = userEvent.setup();

    const sent = open({
      automationPreference: buildAutomationPreference({ dynamic_scan_automation_enabled: false }),
    });

    await user.click(await screen.findByRole('switch', { name: /Enable Automation/i }));

    await waitFor(() =>
      expect(lastWrite(sent)?.body).toEqual({ dynamic_scan_automation_enabled: true })
    );
  });

  it('says so when the offer could not be taken up', async () => {
    const user = userEvent.setup();

    open({}, { automation: false });

    const reported = vi.spyOn(akNotify, 'error');

    server.use(
      http.post(
        `*/${DastAutomationEndpoints.automatedDastFeatureRequest()}`,
        () => new HttpResponse(null, { status: 500 })
      )
    );

    await user.click(await screen.findByText("I'm interested"));

    await waitFor(() => expect(reported).toHaveBeenCalledWith('Failed, please try again'));
  });

  it('says so when scheduling could not be turned on', async () => {
    const user = userEvent.setup();

    open();

    const toggle = await screen.findByRole('switch', { name: akMT('enableAutomation') });

    const reported = vi.spyOn(akNotify, 'error');

    server.use(
      http.put(`*/${DastAutomationEndpoints.automationPreference('*')}`, () =>
        HttpResponse.json({ detail: 'The profile is locked' }, { status: 400 })
      )
    );

    await user.click(toggle);

    await waitFor(() => expect(reported).toHaveBeenCalledWith('The profile is locked'));
  });

  it('says so in its own words when a refusal carries none', async () => {
    const user = userEvent.setup();

    open({
      scanParameterGroups: [
        buildScanParameterGroup({ id: 8, name: 'Checkout flow', is_active: true }),
      ],
    });

    const toggle = await screen.findByRole('switch', { name: 'Checkout flow' });

    const reported = vi.spyOn(akNotify, 'error');

    server.use(
      http.put(
        `*/${DastAutomationEndpoints.scanParameterGroup('*', '*')}`,
        () => new HttpResponse(null, { status: 500 })
      )
    );

    await user.click(toggle);

    await waitFor(() =>
      expect(reported).toHaveBeenCalledWith('Something went wrong, please try again')
    );
  });

  it('withholds the scan window from an organization without AI DAST', async () => {
    open();

    await screen.findByText(akMT('configuration'));

    expect(screen.queryByText(akMT('dastAutomation.scanWindow'))).not.toBeInTheDocument();
  });

  it('offers the scan window to an organization with AI DAST', async () => {
    open({}, { aiDast: true });

    expect(await screen.findByText(akMT('dastAutomation.scanWindow'))).toBeInTheDocument();
  });

  it('shows the hours a window names', async () => {
    open(
      {
        scanWindow: buildScanWindowPreference({
          scan_window_type: 'specific_time',
          scan_window_start_at: '09:00',
          scan_window_end_before: '18:00',
          scan_window_timezone: 'Europe/London',
        }),
      },
      { aiDast: true }
    );

    expect(await screen.findByDisplayValue('09:00')).toBeInTheDocument();
    expect(await screen.findByDisplayValue('18:00')).toBeInTheDocument();
  });

  it('seeds both times and a timezone when the window is narrowed to specific hours', async () => {
    const sent = open(
      { scanWindow: buildScanWindowPreference({ scan_window_type: 'anytime' }) },
      { aiDast: true }
    );

    const user = userEvent.setup();

    await user.click(await screen.findByRole('combobox', { name: '' }));

    await user.click(
      await screen.findByRole('option', { name: akMT('dastAutomation.scanWindowSpecificTime') })
    );

    await waitFor(() => expect(lastWrite(sent)?.method).toBe('PUT'));

    expect(lastWrite(sent)?.body).toMatchObject({
      scan_window_type: 'specific_time',
      scan_window_start_at: '09:00',
      scan_window_end_before: '18:00',
      scan_window_timezone: 'Europe/London',
    });
  });

  it('clears both times and the timezone when the window is opened to any hour', async () => {
    const sent = open(
      {
        scanWindow: buildScanWindowPreference({
          scan_window_type: 'specific_time',
          scan_window_start_at: '09:00',
          scan_window_end_before: '18:00',
          scan_window_timezone: 'Europe/London',
        }),
      },
      { aiDast: true }
    );

    const user = userEvent.setup();

    await user.click(await screen.findByRole('combobox', { name: '' }));

    await user.click(
      await screen.findByRole('option', { name: akMT('dastAutomation.scanWindowAnytime') })
    );

    await waitFor(() => expect(lastWrite(sent)?.method).toBe('PUT'));

    expect(lastWrite(sent)?.body).toMatchObject({
      scan_window_type: 'anytime',
      scan_window_start_at: null,
      scan_window_end_before: null,
      scan_window_timezone: '',
    });
  });

  it('saves a typed time after the typing stops, not on each keystroke', async () => {
    const sent = open({ scanWindow: specificWindow() }, { aiDast: true });

    fireEvent.change(await screen.findByDisplayValue('09:00'), { target: { value: '10:30' } });

    expect(lastWrite(sent)).toBeUndefined();

    await waitFor(() => expect(lastWrite(sent)?.method).toBe('PUT'), { timeout: 3000 });

    expect(lastWrite(sent)?.body).toMatchObject({ scan_window_start_at: '10:30' });
  });

  it('saves a time the browser picker closed on at once', async () => {
    const sent = open({ scanWindow: specificWindow() }, { aiDast: true });

    const user = userEvent.setup();

    await user.click(
      (
        await screen.findAllByRole('button', {
          name: akMT('dastAutomation.scanWindowOpenTimePicker'),
        })
      )[0] as HTMLElement
    );

    // The picker reports what it closed on as a change, where every time moved through is an input.
    fireEvent.change(await screen.findByDisplayValue('09:00'), { target: { value: '11:15' } });

    await waitFor(() => expect(lastWrite(sent)?.method).toBe('PUT'));

    expect(lastWrite(sent)?.body).toMatchObject({ scan_window_start_at: '11:15' });
  });

  it('saves the timezone chosen from the ones the search narrows to', async () => {
    const sent = open({ scanWindow: specificWindow() }, { aiDast: true });

    const user = userEvent.setup();

    await user.click(await screen.findByText(/London/));
    await user.type(await screen.findByPlaceholderText(akMT('search')), 'Kolkata');

    await user.click(await screen.findByText(/Mumbai/));

    await waitFor(() => expect(lastWrite(sent)?.method).toBe('PUT'));

    expect(lastWrite(sent)?.body).toMatchObject({ scan_window_timezone: 'Asia/Kolkata' });
  });

  it('says so where no timezone holds what was typed', async () => {
    open({ scanWindow: specificWindow() }, { aiDast: true });

    const user = userEvent.setup();

    await user.click(await screen.findByText(/London/));
    await user.type(await screen.findByPlaceholderText(akMT('search')), 'nowhere-at-all');

    expect(await screen.findByText(akMT('noResultsFound'))).toBeInTheDocument();
  });

  it('puts the window back as it was where the save is refused', async () => {
    const user = userEvent.setup();

    open({ scanWindow: specificWindow() }, { aiDast: true });

    await screen.findByText(/London/);

    const reported = vi.spyOn(akNotify, 'error');

    server.use(
      http.put(`*/${DastAutomationEndpoints.scanWindowPreference('*')}`, () =>
        HttpResponse.json({ detail: 'The window is locked' }, { status: 400 })
      )
    );

    await user.click(
      document.querySelector('[data-test-dast-automation-scan-window-type]') as HTMLElement
    );

    await user.click(
      await screen.findByRole('option', { name: akMT('dastAutomation.scanWindowAnytime') })
    );

    await waitFor(() => expect(reported).toHaveBeenCalledWith('The window is locked'));

    expect(await screen.findByText(/London/)).toBeInTheDocument();
  });

  it('names the timezone itself where the window holds one this screen does not list', async () => {
    open(
      {
        scanWindow: buildScanWindowPreference({
          scan_window_type: 'specific_time',
          scan_window_start_at: '09:00',
          scan_window_end_before: '18:00',
          scan_window_timezone: 'Mars/Olympus',
        }),
      },
      { aiDast: true }
    );

    expect(await screen.findAllByText(akMT('dastAutomation.scanWindowTimezone'))).not.toHaveLength(
      0
    );
  });

  it('leaves the time as it was when the picker is dismissed', async () => {
    const user = userEvent.setup();

    const sent = open({ scanWindow: specificWindow() }, { aiDast: true });

    const field = await screen.findByLabelText(akMT('dastAutomation.scanWindowStartAt'));

    await user.click(
      document.querySelector(
        '[data-test-dast-automation-scan-window-picker="start"]'
      ) as HTMLElement
    );

    fireEvent(field, new Event('cancel'));

    expect(lastWrite(sent)).toBeUndefined();
  });

  it('lists the scenarios the project holds', async () => {
    const group = buildScanParameterGroup({ name: 'Checkout flow' });

    open({ scanParameterGroups: [group] });

    expect(await screen.findByText('Checkout flow')).toBeInTheDocument();
  });

  it('says so when the project holds no scenarios', async () => {
    open();

    expect(await screen.findByText(akMT('dastAutomation.noScenariosFound'))).toBeInTheDocument();
  });

  it('lists the recorded scenarios for an organization with AI DAST', async () => {
    const scenario = buildScenario({ name: 'Sign in' });

    open({ scenarios: [scenario] }, { aiDast: true });

    expect(await screen.findByText('Sign in')).toBeInTheDocument();
  });

  it('opens the scenario from the cell the toggle stands in', async () => {
    const user = userEvent.setup();
    const openScenario = vi.fn();

    selectOrganization({ aiDast: true });
    mockDastAutomation({ scenarios: [buildScenario({ id: 5, name: 'Sign in' })] });

    renderWithProviders(
      <DastAutomationSettings
        projectId={String(PROJECT.id)}
        onOpenScenario={vi.fn()}
        onOpenScenarioV2={openScenario}
      />
    );

    const toggle = await screen.findByRole('switch', { name: 'Sign in' });

    await user.click(toggle.parentElement as HTMLElement);

    expect(openScenario).toHaveBeenCalledWith(5);
  });

  it('leaves the scenario where it is when the toggle itself is moved', async () => {
    const user = userEvent.setup();
    const openScenario = vi.fn();

    selectOrganization({ aiDast: true });
    mockDastAutomation({ scenarios: [buildScenario({ id: 5, name: 'Sign in' })] });

    renderWithProviders(
      <DastAutomationSettings
        projectId={String(PROJECT.id)}
        onOpenScenario={vi.fn()}
        onOpenScenarioV2={openScenario}
      />
    );

    await user.click(await screen.findByRole('switch', { name: 'Sign in' }));

    expect(openScenario).not.toHaveBeenCalled();
  });

  it('leaves the scenario where it is when the toggle is moved by keyboard', async () => {
    const user = userEvent.setup();
    const openScenario = vi.fn();

    selectOrganization({ aiDast: true });
    mockDastAutomation({ scenarios: [buildScenario({ id: 5, name: 'Sign in' })] });

    renderWithProviders(
      <DastAutomationSettings
        projectId={String(PROJECT.id)}
        onOpenScenario={vi.fn()}
        onOpenScenarioV2={openScenario}
      />
    );

    (await screen.findByRole('switch', { name: 'Sign in' })).focus();

    await user.keyboard('{Enter}');

    expect(openScenario).not.toHaveBeenCalled();
  });

  it('draws no device criteria while a scan takes any device', async () => {
    open({ devicePreference: buildDevicePreference({ ds_automated_device_selection: 0 }) });

    await screen.findByText(akMT('devicePreferences'));

    expect(
      document.querySelector('[data-test-dast-automation-device-criteria]')
    ).not.toBeInTheDocument();
  });

  it('saves the choice to pick a device by criteria', async () => {
    const user = userEvent.setup();

    const sent = open({
      devicePreference: buildDevicePreference({ ds_automated_device_selection: 0 }),
    });

    await screen.findByText(akMT('devicePreferences'));

    await user.click(
      document.querySelector('[data-test-dast-automation-device-selection]') as HTMLElement
    );

    await user.click(await screen.findByRole('option', { name: akMT('defineDeviceCriteria') }));

    await waitFor(() =>
      expect(lastWrite(sent)?.body).toMatchObject({ ds_automated_device_selection: 1 })
    );
  });

  it('saves the device type a scan asks for', async () => {
    const user = userEvent.setup();

    const sent = open({
      devicePreference: buildDevicePreference({
        ds_automated_device_selection: 1,
        ds_automated_device_type: 0,
      }),
    });

    await user.click(await screen.findByRole('radio', { name: akMT('phone') }));

    await waitFor(() =>
      expect(lastWrite(sent)?.body).toMatchObject({ ds_automated_device_type: 1 })
    );
  });

  it('saves the minimum OS version from the versions the project has devices for', async () => {
    const user = userEvent.setup();

    const sent = open({
      devicePreference: buildDevicePreference({
        ds_automated_device_selection: 1,
        ds_automated_platform_version_min: '',
      }),
      availableDevices: [
        buildAvailableDevice({ platform_version: '13.0' }),
        buildAvailableDevice({ platform_version: '14.0' }),
      ],
    });

    await openMinVersions(user);

    await user.click(await screen.findByRole('option', { name: '14.0' }));

    await waitFor(() =>
      expect(lastWrite(sent)?.body).toMatchObject({ ds_automated_platform_version_min: '14.0' })
    );
  });

  it('clears the minimum OS version when any version is chosen', async () => {
    const user = userEvent.setup();

    const sent = open({
      devicePreference: buildDevicePreference({
        ds_automated_device_selection: 1,
        ds_automated_platform_version_min: '13.0',
      }),
      availableDevices: [buildAvailableDevice({ platform_version: '13.0' })],
    });

    await openMinVersions(user);

    await user.click(await screen.findByRole('option', { name: akMT('anyVersion') }));

    await waitFor(() =>
      expect(lastWrite(sent)?.body).toMatchObject({ ds_automated_platform_version_min: '' })
    );
  });

  it('switches a scenario off from its row', async () => {
    const user = userEvent.setup();

    const sent = open({
      scanParameterGroups: [
        buildScanParameterGroup({ id: 8, name: 'Checkout flow', is_active: true }),
      ],
    });

    await user.click(await screen.findByRole('switch', { name: 'Checkout flow' }));

    await waitFor(() => expect(lastWrite(sent)?.body).toMatchObject({ is_active: false }));
  });

  it('opens the scenario the row names', async () => {
    const user = userEvent.setup();
    const onOpenScenario = vi.fn();

    selectOrganization({});

    mockDastAutomation({
      scanParameterGroups: [buildScanParameterGroup({ id: 8, name: 'Checkout flow' })],
    });

    renderWithProviders(
      <DastAutomationSettings
        projectId={String(PROJECT.id)}
        onOpenScenario={onOpenScenario}
        onOpenScenarioV2={vi.fn()}
      />
    );

    await user.click(await screen.findByText('Checkout flow'));

    expect(onOpenScenario).toHaveBeenCalledWith(8);
  });

  it('switches on a scenario added as active, which the add itself does not do', async () => {
    const user = userEvent.setup();

    const sent = open({ scanParameterGroups: [] });

    await user.click(await screen.findByText(akMT('dastAutomation.addScenario')));
    await user.type(await screen.findByRole('textbox'), 'Checkout flow');
    await user.click(screen.getByRole('switch', { name: akMT('status') }));
    await user.click(screen.getByRole('button', { name: akMT('add') }));

    await waitFor(() =>
      expect(lastWrite(sent)?.body).toMatchObject({ name: 'Checkout flow', is_active: true })
    );
  });

  it('keeps the add from being sent when the dialog is cancelled', async () => {
    const user = userEvent.setup();

    const sent = open({ scanParameterGroups: [] });

    await user.click(await screen.findByText(akMT('dastAutomation.addScenario')));
    await user.type(await screen.findByRole('textbox'), 'Checkout flow');
    await user.click(screen.getByRole('button', { name: akMT('cancel') }));

    expect(lastWrite(sent)).toBeUndefined();
  });

  it('renames a recorded scenario', async () => {
    const user = userEvent.setup();

    const sent = open({ scenarios: [buildScenario({ id: 5, name: 'Sign in' })] }, { aiDast: true });

    await user.click(
      await screen.findByRole('button', { name: akMT('dastAutomation.editScenario') })
    );

    const field = await screen.findByRole('textbox');

    await user.clear(field);
    await user.type(field, 'Sign in again');

    await user.click(screen.getByRole('button', { name: akMT('save') }));

    await waitFor(() => expect(lastWrite(sent)?.body).toMatchObject({ name: 'Sign in again' }));
  });

  it('withholds the rename of the login scenario, which is the system’s own', async () => {
    open(
      { scenarios: [buildScenario({ id: 5, name: 'Login', type: SCENARIO_TYPES.LOGIN })] },
      { aiDast: true }
    );

    expect(
      await screen.findByRole('button', { name: akMT('dastAutomation.editScenario') })
    ).toBeDisabled();
  });

  it('leaves the add undone when the dialog is dismissed', async () => {
    const user = userEvent.setup();

    const sent = open({ scanParameterGroups: [] });

    await user.click(await screen.findByText(akMT('dastAutomation.addScenario')));
    await user.keyboard('{Escape}');

    await waitFor(() =>
      expect(
        document.querySelector('[data-test-dast-automation-add-scenario]')
      ).not.toBeInTheDocument()
    );

    expect(lastWrite(sent)).toBeUndefined();
  });

  it('leaves the rename undone when the dialog is dismissed', async () => {
    const user = userEvent.setup();

    const sent = open({ scenarios: [buildScenario({ id: 5, name: 'Sign in' })] }, { aiDast: true });

    await user.click(
      await screen.findByRole('button', { name: akMT('dastAutomation.editScenario') })
    );

    await user.keyboard('{Escape}');

    await waitFor(() =>
      expect(
        document.querySelector('[data-test-dast-automation-edit-scenario]')
      ).not.toBeInTheDocument()
    );

    expect(lastWrite(sent)).toBeUndefined();
  });

  it('puts the toggle back where the state could not be saved', async () => {
    const user = userEvent.setup();

    open({
      scanParameterGroups: [
        buildScanParameterGroup({ id: 8, name: 'Checkout flow', is_active: true }),
      ],
    });

    const toggle = await screen.findByRole('switch', { name: 'Checkout flow' });

    const reported = vi.spyOn(akNotify, 'error');

    server.use(
      http.put(`*/${DastAutomationEndpoints.scanParameterGroup('*', '*')}`, () =>
        HttpResponse.json({ detail: 'The scenario is locked' }, { status: 400 })
      )
    );

    await user.click(toggle);

    await waitFor(() => expect(reported).toHaveBeenCalledWith('The scenario is locked'));

    expect(toggle).toBeChecked();
  });

  it('says so when the rename could not be saved', async () => {
    const user = userEvent.setup();

    open({ scenarios: [buildScenario({ id: 5, name: 'Sign in' })] }, { aiDast: true });

    await user.click(
      await screen.findByRole('button', { name: akMT('dastAutomation.editScenario') })
    );

    const field = await screen.findByRole('textbox');

    await user.clear(field);
    await user.type(field, 'Sign in again');

    const reported = vi.spyOn(akNotify, 'error');

    server.use(
      http.put(`*/${DastAutomationEndpoints.scenario('*', '*')}`, () =>
        HttpResponse.json({ detail: 'The scenario is locked' }, { status: 400 })
      )
    );

    await user.click(screen.getByRole('button', { name: akMT('save') }));

    await waitFor(() => expect(reported).toHaveBeenCalledWith('The scenario is locked'));
  });

  it('says so when a scenario could not be added', async () => {
    const user = userEvent.setup();

    open({ scanParameterGroups: [] });

    await user.click(await screen.findByText(akMT('dastAutomation.addScenario')));
    await user.type(await screen.findByRole('textbox'), 'Checkout flow');

    const reported = vi.spyOn(akNotify, 'error');

    server.use(
      http.post(`*/${DastAutomationEndpoints.scanParameterGroups('*')}`, () =>
        HttpResponse.json({ detail: 'The scenario is locked' }, { status: 400 })
      )
    );

    await user.click(screen.getByRole('button', { name: akMT('add') }));

    await waitFor(() => expect(reported).toHaveBeenCalledWith('The scenario is locked'));
  });

  it('adds a recorded scenario', async () => {
    const user = userEvent.setup();
    const sent = open({ scenarios: [] }, { aiDast: true });

    await user.click(await screen.findByText(akMT('dastAutomation.addScenario')));
    await user.type(await screen.findByRole('textbox'), 'Sign in');
    await user.click(screen.getByRole('button', { name: akMT('add') }));

    await waitFor(() => expect(lastWrite(sent)?.body).toMatchObject({ name: 'Sign in' }));
  });
});

describe('the end of the scan window', () => {
  it('saves a typed end time after the typing stops', async () => {
    const sent = open({ scanWindow: specificWindow() }, { aiDast: true });

    fireEvent.change(await screen.findByDisplayValue('18:00'), { target: { value: '20:30' } });

    await waitFor(() => expect(lastWrite(sent)?.method).toBe('PUT'), { timeout: 3000 });

    expect(lastWrite(sent)?.body).toMatchObject({ scan_window_end_before: '20:30' });
  });

  it('saves an end time the browser picker closed on at once', async () => {
    const sent = open({ scanWindow: specificWindow() }, { aiDast: true });

    const user = userEvent.setup();

    await user.click(
      (
        await screen.findAllByRole('button', {
          name: akMT('dastAutomation.scanWindowOpenTimePicker'),
        })
      )[1] as HTMLElement
    );

    fireEvent.change(await screen.findByDisplayValue('18:00'), { target: { value: '21:15' } });

    await waitFor(() => expect(lastWrite(sent)?.method).toBe('PUT'));

    expect(lastWrite(sent)?.body).toMatchObject({ scan_window_end_before: '21:15' });
  });

  it('leaves both fields empty where the window narrows to no hours yet', async () => {
    open(
      {
        scanWindow: buildScanWindowPreference({
          scan_window_type: 'specific_time',
          scan_window_start_at: null,
          scan_window_end_before: null,
          scan_window_timezone: 'Europe/London',
        }),
      },
      { aiDast: true }
    );

    expect(await screen.findByLabelText(akMT('dastAutomation.scanWindowStartAt'))).toHaveValue('');
    expect(screen.getByLabelText(akMT('dastAutomation.scanWindowEndBefore'))).toHaveValue('');
  });

  it('reports a refusal that says nothing', async () => {
    const user = userEvent.setup();

    open({ scanWindow: specificWindow() }, { aiDast: true });

    await screen.findByText(/London/);

    const reported = vi.spyOn(akNotify, 'error').mockReturnValue('');

    server.use(
      http.put(`*/${DastAutomationEndpoints.scanWindowPreference('*')}`, () =>
        HttpResponse.json(null, { status: 500 })
      )
    );

    await user.click(
      document.querySelector('[data-test-dast-automation-scan-window-type]') as HTMLElement
    );

    await user.click(
      await screen.findByRole('option', { name: akMT('dastAutomation.scanWindowAnytime') })
    );

    await waitFor(() =>
      expect(reported).toHaveBeenCalledWith('Something went wrong, please try again')
    );
  });
});
