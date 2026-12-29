import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { configurationStore } from '@irene/api/stores/configuration';
import { organizationStore } from '@irene/api/stores/organization';
import { akMT } from '@irene/translations/intl';

import {
  buildOrganization,
  buildOrganizationMe,
  buildProject,
  buildProjectLastFile,
  buildScanParameterGroup,
  buildScenarioDetail,
  buildServerConfiguration,
} from '@tests/factories';

import {
  mockAnalysisSettings,
  mockDastAutomation,
  mockIntegrations,
  mockProfileSettings,
  mockProject,
  mockProjectAccess,
} from '@tests/project-settings';

import { ProjectSettings } from '@/embed/pages/project-settings';
import { setHostDrawsTheWait } from '@/embed/screen-wait';
import { renderWithProviders } from '@tests/render';

const PROJECT = buildProject({ id: 314, last_file: buildProjectLastFile() });
const HOST_PATH = `/dashboard/project/${PROJECT.id}/settings`;

/** Puts the host at an address, as it would be before the screen mounts. */
const hostIsAt = (pathname: string) => window.history.replaceState({}, '', pathname);

beforeEach(() => {
  hostIsAt(HOST_PATH);
  setHostDrawsTheWait(false);

  configurationStore.getState().setServerConfiguration(buildServerConfiguration());
  organizationStore.getState().select(buildOrganization(), buildOrganizationMe());

  mockProject(PROJECT);
  mockProfileSettings();
  mockProjectAccess();
  mockAnalysisSettings();
  mockIntegrations();
  mockDastAutomation();
});

afterEach(() => {
  setHostDrawsTheWait(false);
  organizationStore.getState().clear();
  configurationStore.getState().clear();
});

describe('the embedded project settings', () => {
  it('names the project the host address points at', async () => {
    renderWithProviders(<ProjectSettings />);

    expect(await screen.findByText(PROJECT.package_name)).toBeInTheDocument();
    expect(screen.getByText(`Project ID - ${PROJECT.id}`)).toBeInTheDocument();
  });

  it('leaves the host address alone', async () => {
    renderWithProviders(<ProjectSettings />);

    await screen.findByText(PROJECT.package_name);

    expect(window.location.pathname).toBe(HOST_PATH);
  });

  it('draws the general tab and keeps every other tab in this app', async () => {
    renderWithProviders(<ProjectSettings />);

    await screen.findByText(PROJECT.package_name);

    expect(screen.getByRole('tab', { name: akMT('generalSettings') })).toHaveAttribute(
      'aria-selected',
      'true'
    );

    expect(screen.getByRole('tab', { name: akMT('analysisSettings') })).not.toHaveAttribute('href');
    expect(screen.getByRole('tab', { name: akMT('integrations') })).not.toHaveAttribute('href');

    expect(screen.getByRole('tab', { name: akMT('dastAutomation.title') })).not.toHaveAttribute(
      'href'
    );
  });

  it('withholds the DAST automation tab from an enterprise install', async () => {
    configurationStore
      .getState()
      .setServerConfiguration(buildServerConfiguration({ enterprise: true }));

    renderWithProviders(<ProjectSettings />);

    await screen.findByText(PROJECT.package_name);

    expect(
      screen.queryByRole('tab', { name: akMT('dastAutomation.title') })
    ).not.toBeInTheDocument();
  });

  it('offers the DAST automation tab on a hosted install', async () => {
    renderWithProviders(<ProjectSettings />);

    await screen.findByText(PROJECT.package_name);

    expect(screen.getByRole('tab', { name: akMT('dastAutomation.title') })).toBeInTheDocument();
  });

  it('opens the DAST automation tab here and writes its address', async () => {
    renderWithProviders(<ProjectSettings />);

    await screen.findByText(PROJECT.package_name);

    await userEvent.click(screen.getByRole('tab', { name: akMT('dastAutomation.title') }));

    await waitFor(() =>
      expect(screen.getByRole('tab', { name: akMT('dastAutomation.title') })).toHaveAttribute(
        'aria-selected',
        'true'
      )
    );

    expect(await screen.findByText(akMT('dynamicScanAutomation'))).toBeInTheDocument();
    expect(window.location.pathname).toBe(`${HOST_PATH}/dast-automation`);
  });

  it('opens the analysis tab here and writes its address', async () => {
    renderWithProviders(<ProjectSettings />);

    await screen.findByText(PROJECT.package_name);

    await userEvent.click(screen.getByRole('tab', { name: akMT('analysisSettings') }));

    await waitFor(() =>
      expect(screen.getByRole('tab', { name: akMT('analysisSettings') })).toHaveAttribute(
        'aria-selected',
        'true'
      )
    );

    expect(await screen.findByText(akMT('showUntestedAnalysis'))).toBeInTheDocument();
    expect(window.location.pathname).toBe(`${HOST_PATH}/analysis`);
  });

  it('draws the analysis tab when the host address points at it', async () => {
    hostIsAt(`${HOST_PATH}/analysis`);

    renderWithProviders(<ProjectSettings />);

    expect(await screen.findByText(akMT('showUntestedAnalysis'))).toBeInTheDocument();
  });

  it('opens the integrations tab here and writes its address', async () => {
    renderWithProviders(<ProjectSettings />);

    await screen.findByText(PROJECT.package_name);

    await userEvent.click(screen.getByRole('tab', { name: akMT('integrations') }));

    await waitFor(() =>
      expect(screen.getByRole('tab', { name: akMT('integrations') })).toHaveAttribute(
        'aria-selected',
        'true'
      )
    );

    expect(await screen.findByText(akMT('github'))).toBeInTheDocument();
    expect(window.location.pathname).toBe(`${HOST_PATH}/integrations`);
  });

  it('draws the integrations tab when the host address points at it', async () => {
    hostIsAt(`${HOST_PATH}/integrations`);

    renderWithProviders(<ProjectSettings />);

    expect(await screen.findByText(akMT('serviceNow.title'))).toBeInTheDocument();
  });

  it('draws a first-generation scenario when the host address points at one', async () => {
    const scenario = buildScanParameterGroup({ id: 42, name: 'Checkout flow' });

    mockDastAutomation({ openScenario: scenario });

    hostIsAt(`${HOST_PATH}/dast-automation-scenario/${scenario.id}`);

    renderWithProviders(<ProjectSettings />);

    expect(await screen.findByText('Checkout flow')).toBeInTheDocument();
    expect(await screen.findByText(akMT('allProjects'))).toBeInTheDocument();
  });

  it('draws a recorded scenario when the host address points at one', async () => {
    const detail = buildScenarioDetail({ id: 42, name: 'Sign in' });

    mockDastAutomation({ openScenarioDetail: detail });

    hostIsAt(`${HOST_PATH}/dast-automation-scenario-v2/${detail.id}`);

    renderWithProviders(<ProjectSettings />);

    expect(await screen.findByText('Sign in')).toBeInTheDocument();
    expect(await screen.findByText(akMT('allProjects'))).toBeInTheDocument();
  });

  it('opens one scenario from the DAST automation tab and writes its address', async () => {
    const scenario = buildScanParameterGroup({ id: 42, name: 'Checkout flow' });

    mockDastAutomation({ scanParameterGroups: [scenario], openScenario: scenario });

    const organization = buildOrganization();
    organization.features.dynamicscan_automation = true;

    organizationStore
      .getState()
      .select(organization, buildOrganizationMe({ has_security_permission: true }));

    hostIsAt(`${HOST_PATH}/dast-automation`);

    renderWithProviders(<ProjectSettings />);

    await userEvent.click(await screen.findByText('Checkout flow'));

    await waitFor(() =>
      expect(window.location.pathname).toBe(`${HOST_PATH}/dast-automation-scenario/${scenario.id}`)
    );
  });

  it('returns to the DAST automation tab once the open scenario is removed', async () => {
    const scenario = buildScanParameterGroup({ id: 42, name: 'Checkout flow', is_default: false });

    mockDastAutomation({ openScenario: scenario });

    hostIsAt(`${HOST_PATH}/dast-automation-scenario/${scenario.id}`);

    renderWithProviders(<ProjectSettings />);

    const controls = await screen.findAllByRole('button', { name: akMT('delete') });

    await userEvent.click(controls[0] as HTMLElement);
    await userEvent.click(await screen.findByRole('button', { name: akMT('yesDelete') }));

    await waitFor(() => expect(window.location.pathname).toBe(`${HOST_PATH}/dast-automation`));
  });

  it('sends the reader back to the listing when the address names no project', async () => {
    hostIsAt('/dashboard/project');

    renderWithProviders(<ProjectSettings />);

    await waitFor(() => expect(screen.queryByText(PROJECT.package_name)).not.toBeInTheDocument());
  });
});
