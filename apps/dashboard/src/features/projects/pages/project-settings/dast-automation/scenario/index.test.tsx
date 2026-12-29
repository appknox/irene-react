import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DastAutomationEndpoints } from '@irene/api/services/dast-automation/endpoints';
import { organizationStore } from '@irene/api/stores/organization';
import { akMT } from '@irene/translations/intl';
import { akNotify } from '@irene/ui/notify';

import {
  buildOrganization,
  buildOrganizationMe,
  buildProject,
  buildScanParameter,
  buildScanParameterGroup,
} from '@tests/factories';

import {
  mockDastAutomation,
  mockProject,
  type DastAutomationScenario,
  type SentRequest,
} from '@tests/project-settings';

import { DastScenarioPage } from '@/features/projects/pages/project-settings/dast-automation/scenario';
import { renderWithProviders } from '@tests/render';
import { server } from '@tests/server';

const PROJECT = buildProject({ id: 77 });
const SCENARIO = buildScanParameterGroup({ id: 5, name: 'Checkout flow', is_default: false });

/** The last write the screen sent, which is what a save asserts on. */
const lastWrite = (sent: SentRequest[]) => sent.at(-1);

/** Serves the screen and draws it, returning the writes it sends. */
const open = (scenario: DastAutomationScenario = {}, onDeleted = vi.fn()) => {
  const sent = mockDastAutomation({ openScenario: SCENARIO, ...scenario });

  renderWithProviders(
    <DastScenarioPage
      projectId={String(PROJECT.id)}
      scenarioId={String(SCENARIO.id)}
      onDeleted={onDeleted}
    />
  );

  return sent;
};

beforeEach(() => {
  mockProject(PROJECT);
  organizationStore.getState().select(buildOrganization({ id: 3 }), buildOrganizationMe());
});

afterEach(() => {
  vi.restoreAllMocks();
  organizationStore.getState().clear();
});

describe('one DAST scenario', () => {
  it('names the open scenario', async () => {
    open();

    expect(await screen.findByText('Checkout flow')).toBeInTheDocument();
  });

  it('shows the scenario switched on once it is', async () => {
    const user = userEvent.setup();

    const sent = open({ openScenario: { ...SCENARIO, is_active: false } });

    const toggle = await screen.findByRole('switch', { name: SCENARIO.name });

    expect(toggle).not.toBeChecked();

    await user.click(toggle);

    await waitFor(() => expect(toggle).toBeChecked());

    expect(lastWrite(sent)?.body).toMatchObject({ is_active: true });
  });

  it('says so when the scenario holds no parameters', async () => {
    open({ scanParameters: [] });

    expect(await screen.findByText(akMT('noDataAvailable'))).toBeInTheDocument();
  });

  it('lists the parameters the scenario holds', async () => {
    const parameter = buildScanParameter({ name: 'username', value: 'tester' });

    open({ scanParameters: [parameter] });

    expect(await screen.findByText('username')).toBeInTheDocument();
    expect(await screen.findByDisplayValue('tester')).toBeInTheDocument();
  });

  it('hides a masked value', async () => {
    const parameter = buildScanParameter({ name: 'password', is_secure: true });

    open({ scanParameters: [parameter] });

    expect(await screen.findByLabelText('password')).toHaveAttribute('type', 'password');
  });

  it('draws the lock on a masked parameter, which is a password field until it is edited', async () => {
    open({ scanParameters: [buildScanParameter({ name: 'password', is_secure: true })] });

    await screen.findByLabelText('password');

    expect(
      document.querySelector('[data-test-scenario-parameter-item-secure]')
    ).toBeInTheDocument();
  });

  it('masks a parameter once the masking is confirmed', async () => {
    const user = userEvent.setup();

    const parameter = buildScanParameter({ name: 'username', value: 'root', is_secure: false });

    const sent = open({ scanParameters: [parameter] });

    await screen.findByLabelText('username');

    await user.click(
      document.querySelector('[data-test-scenario-parameter-item-secure]') as HTMLElement
    );

    await user.click(await screen.findByText(akMT('yesSecure')));

    await waitFor(() => expect(lastWrite(sent)?.method).toBe('PUT'));

    expect(lastWrite(sent)?.body).toMatchObject({
      name: 'username',
      value: 'root',
      is_secure: true,
    });
  });

  it('leaves a masked parameter masked when its lock is clicked', async () => {
    const user = userEvent.setup();

    const sent = open({
      scanParameters: [buildScanParameter({ name: 'password', is_secure: true })],
    });

    await screen.findByLabelText('password');

    await user.click(
      document.querySelector('[data-test-scenario-parameter-item-secure]') as HTMLElement
    );

    expect(screen.queryByText(akMT('yesSecure'))).not.toBeInTheDocument();
    expect(lastWrite(sent)).toBeUndefined();
  });

  it('withholds the Add control until both fields are typed', async () => {
    const user = userEvent.setup();

    open();

    const add = await screen.findByRole('button', { name: akMT('add') });

    expect(add).toBeDisabled();

    const fields = screen.getAllByPlaceholderText(akMT('dastAutomation.enterType'));

    await user.type(fields[0] as HTMLElement, 'username');

    expect(add).toBeDisabled();
  });

  it('adds one parameter', async () => {
    const user = userEvent.setup();
    const sent = open();

    const fields = await screen.findAllByPlaceholderText(akMT('dastAutomation.enterType'));

    await user.type(fields[0] as HTMLElement, 'username');
    await user.type(fields[1] as HTMLElement, 'tester');
    await user.click(screen.getByRole('button', { name: akMT('add') }));

    await waitFor(() =>
      expect(lastWrite(sent)?.body).toEqual({ name: 'username', value: 'tester' })
    );
  });

  it('saves an edited value', async () => {
    const user = userEvent.setup();
    const parameter = buildScanParameter({ name: 'username', value: 'tester' });
    const sent = open({ scanParameters: [parameter] });

    const field = await screen.findByLabelText('username');

    await user.clear(field);
    await user.type(field, 'someone');
    await user.click(screen.getByRole('button', { name: akMT('save') }));

    await waitFor(() =>
      expect(lastWrite(sent)?.body).toMatchObject({ name: 'username', value: 'someone' })
    );
  });

  it('puts an edited value back as it was when the edit is cancelled', async () => {
    const user = userEvent.setup();
    const parameter = buildScanParameter({ name: 'username', value: 'tester' });

    const sent = open({ scanParameters: [parameter] });

    const field = await screen.findByLabelText('username');

    await user.clear(field);
    await user.type(field, 'someone');
    await user.click(screen.getByRole('button', { name: akMT('cancel') }));

    expect(field).toHaveValue('tester');
    expect(lastWrite(sent)).toBeUndefined();
  });

  it('leaves the field as text again when it is left holding what it held', async () => {
    const user = userEvent.setup();
    const parameter = buildScanParameter({ name: 'username', value: 'tester' });

    open({ scanParameters: [parameter] });

    const field = await screen.findByLabelText('username');

    await user.click(field);

    expect(screen.getByRole('button', { name: akMT('save') })).toBeInTheDocument();

    await user.tab();

    await waitFor(() =>
      expect(screen.queryByRole('button', { name: akMT('save') })).not.toBeInTheDocument()
    );
  });

  it('puts the value back when the field is left empty', async () => {
    const user = userEvent.setup();
    const parameter = buildScanParameter({ name: 'username', value: 'tester' });

    open({ scanParameters: [parameter] });

    const field = await screen.findByLabelText('username');

    await user.clear(field);
    await user.tab();

    await waitFor(() => expect(field).toHaveValue('tester'));
  });

  it('starts the edit of a masked value from an empty field', async () => {
    const user = userEvent.setup();

    const parameter = buildScanParameter({ name: 'password', value: 'secret', is_secure: true });

    open({ scanParameters: [parameter] });

    const field = await screen.findByLabelText('password');

    await user.click(field);

    expect(field).toHaveValue('');
  });

  it('keeps the value unmasked when the masking is cancelled', async () => {
    const user = userEvent.setup();
    const parameter = buildScanParameter({ name: 'username', value: 'tester' });

    const sent = open({ scanParameters: [parameter] });

    await screen.findByLabelText('username');

    await user.click(
      document.querySelector('[data-test-scenario-parameter-item-secure]') as HTMLElement
    );

    await user.click(await screen.findByText(akMT('cancel')));

    await waitFor(() =>
      expect(document.querySelector('[data-test-scenario-mask-parameter]')).not.toBeInTheDocument()
    );

    expect(lastWrite(sent)).toBeUndefined();
  });

  it('keeps the parameter when its removal is cancelled', async () => {
    const user = userEvent.setup();
    const parameter = buildScanParameter({ name: 'username', value: 'tester' });

    const sent = open({ scanParameters: [parameter] });

    const controls = await screen.findAllByRole('button', { name: akMT('delete') });

    await user.click(controls[1] as HTMLElement);

    await user.click(
      document.querySelector('[data-test-scenario-delete-parameter-cancel]') as HTMLElement
    );

    await waitFor(() =>
      expect(
        document.querySelector('[data-test-scenario-delete-parameter]')
      ).not.toBeInTheDocument()
    );

    expect(lastWrite(sent)).toBeUndefined();
  });

  it('keeps the scenario when its removal is cancelled', async () => {
    const user = userEvent.setup();
    const onDeleted = vi.fn();

    open({}, onDeleted);

    const controls = await screen.findAllByRole('button', { name: akMT('delete') });

    await user.click(controls[0] as HTMLElement);

    await user.click(document.querySelector('[data-test-scenario-delete-cancel]') as HTMLElement);

    await waitFor(() =>
      expect(document.querySelector('[data-test-scenario-delete]')).not.toBeInTheDocument()
    );

    expect(onDeleted).not.toHaveBeenCalled();
  });

  it('switches the scenario off from its header', async () => {
    const user = userEvent.setup();

    const sent = open({
      openScenario: buildScanParameterGroup({ id: 5, name: 'Checkout flow', is_active: true }),
    });

    await user.click(await screen.findByRole('switch', { name: 'Checkout flow' }));

    await waitFor(() => expect(lastWrite(sent)?.body).toMatchObject({ is_active: false }));
  });

  it('clears a typed input type', async () => {
    const user = userEvent.setup();

    open();

    const fields = await screen.findAllByPlaceholderText(akMT('dastAutomation.enterType'));

    await user.type(fields[0] as HTMLElement, 'username');

    await user.click(
      document.querySelector('[data-test-scenario-add-parameter-type-clear]') as HTMLElement
    );

    expect(fields[0]).toHaveValue('');
  });

  it('clears a typed input value', async () => {
    const user = userEvent.setup();

    open();

    const fields = await screen.findAllByPlaceholderText(akMT('dastAutomation.enterType'));

    await user.type(fields[1] as HTMLElement, 'tester');

    await user.click(
      document.querySelector('[data-test-scenario-add-parameter-value-clear]') as HTMLElement
    );

    expect(fields[1]).toHaveValue('');
  });

  it('leaves the masking undone when its dialog is dismissed', async () => {
    const user = userEvent.setup();
    const parameter = buildScanParameter({ name: 'username', value: 'tester' });

    const sent = open({ scanParameters: [parameter] });

    await screen.findByLabelText('username');

    await user.click(
      document.querySelector('[data-test-scenario-parameter-item-secure]') as HTMLElement
    );

    await screen.findByText(akMT('yesSecure'));

    await user.keyboard('{Escape}');

    await waitFor(() =>
      expect(document.querySelector('[data-test-scenario-mask-parameter]')).not.toBeInTheDocument()
    );

    expect(lastWrite(sent)).toBeUndefined();
  });

  it('leaves the parameter in place when its removal dialog is dismissed', async () => {
    const user = userEvent.setup();
    const parameter = buildScanParameter({ name: 'username', value: 'tester' });

    const sent = open({ scanParameters: [parameter] });

    const controls = await screen.findAllByRole('button', { name: akMT('delete') });

    await user.click(controls[1] as HTMLElement);
    await user.keyboard('{Escape}');

    await waitFor(() =>
      expect(
        document.querySelector('[data-test-scenario-delete-parameter]')
      ).not.toBeInTheDocument()
    );

    expect(lastWrite(sent)).toBeUndefined();
  });

  it('leaves the scenario in place when its removal dialog is dismissed', async () => {
    const user = userEvent.setup();
    const onDeleted = vi.fn();

    open({}, onDeleted);

    const controls = await screen.findAllByRole('button', { name: akMT('delete') });

    await user.click(controls[0] as HTMLElement);
    await user.keyboard('{Escape}');

    await waitFor(() =>
      expect(document.querySelector('[data-test-scenario-delete]')).not.toBeInTheDocument()
    );

    expect(onDeleted).not.toHaveBeenCalled();
  });

  it('removes one parameter once the removal is confirmed', async () => {
    const user = userEvent.setup();
    const parameter = buildScanParameter({ name: 'username', value: 'tester' });
    const sent = open({ scanParameters: [parameter] });

    const controls = await screen.findAllByRole('button', { name: akMT('delete') });

    await user.click(controls[1] as HTMLElement);
    await user.click(await screen.findByRole('button', { name: akMT('yesDelete') }));

    await waitFor(() => expect(lastWrite(sent)?.url).toContain('scan_parameters'));
  });

  it('leaves the screen once the scenario is removed', async () => {
    const user = userEvent.setup();
    const onDeleted = vi.fn();

    open({}, onDeleted);

    const controls = await screen.findAllByRole('button', { name: akMT('delete') });

    await user.click(controls[0] as HTMLElement);
    await user.click(await screen.findByRole('button', { name: akMT('yesDelete') }));

    await waitFor(() => expect(onDeleted).toHaveBeenCalled());
  });

  it('says so when the scenario could not be removed', async () => {
    const user = userEvent.setup();
    const onDeleted = vi.fn();

    open({}, onDeleted);

    const controls = await screen.findAllByRole('button', { name: akMT('delete') });

    const reported = vi.spyOn(akNotify, 'error');

    server.use(
      http.delete(`*/${DastAutomationEndpoints.scanParameterGroup('*', '*')}`, () =>
        HttpResponse.json({ detail: 'The scenario is in use' }, { status: 400 })
      )
    );

    await user.click(controls[0] as HTMLElement);
    await user.click(await screen.findByRole('button', { name: akMT('yesDelete') }));

    await waitFor(() => expect(reported).toHaveBeenCalledWith('The scenario is in use'));

    expect(onDeleted).not.toHaveBeenCalled();
  });

  it('says so when a parameter could not be removed', async () => {
    const user = userEvent.setup();
    const parameter = buildScanParameter({ name: 'username', value: 'tester' });

    open({ scanParameters: [parameter] });

    const controls = await screen.findAllByRole('button', { name: akMT('delete') });

    const reported = vi.spyOn(akNotify, 'error');

    server.use(
      http.delete(`*/${DastAutomationEndpoints.scanParameter('*', '*')}`, () =>
        HttpResponse.json({ detail: 'The parameter is in use' }, { status: 400 })
      )
    );

    await user.click(controls[1] as HTMLElement);
    await user.click(await screen.findByRole('button', { name: akMT('yesDelete') }));

    await waitFor(() => expect(reported).toHaveBeenCalledWith('The parameter is in use'));
  });

  it('says so when a parameter could not be removed and the server gave no reason', async () => {
    const user = userEvent.setup();
    const parameter = buildScanParameter({ name: 'username', value: 'tester' });

    open({ scanParameters: [parameter] });

    const controls = await screen.findAllByRole('button', { name: akMT('delete') });

    const reported = vi.spyOn(akNotify, 'error').mockReturnValue('');

    server.use(
      http.delete(`*/${DastAutomationEndpoints.scanParameter('*', '*')}`, () =>
        HttpResponse.json(null, { status: 500 })
      )
    );

    await user.click(controls[1] as HTMLElement);
    await user.click(await screen.findByRole('button', { name: akMT('yesDelete') }));

    await waitFor(() =>
      expect(reported).toHaveBeenCalledWith('Something went wrong, please try again')
    );
  });

  it('says so when a parameter could not be saved and the server gave no reason', async () => {
    const user = userEvent.setup();
    const parameter = buildScanParameter({ name: 'username', value: 'tester' });

    open({ scanParameters: [parameter] });

    const reported = vi.spyOn(akNotify, 'error').mockReturnValue('');

    server.use(
      http.put(`*/${DastAutomationEndpoints.scanParameter('*', '*')}`, () =>
        HttpResponse.json(null, { status: 500 })
      )
    );

    const field = await screen.findByLabelText('username');

    await user.clear(field);
    await user.type(field, 'changed');
    await user.click(screen.getByRole('button', { name: akMT('save') }));

    await waitFor(() =>
      expect(reported).toHaveBeenCalledWith('Something went wrong, please try again')
    );
  });

  it('says what is wrong with an input type the scenario already holds', async () => {
    const user = userEvent.setup();

    open();

    const fields = await screen.findAllByPlaceholderText(akMT('dastAutomation.enterType'));

    await user.type(fields[0] as HTMLElement, 'username');
    await user.type(fields[1] as HTMLElement, 'tester');

    server.use(
      http.post(`*/${DastAutomationEndpoints.scanParameters('*')}`, () =>
        HttpResponse.json({ name: ['This type is already held'] }, { status: 400 })
      )
    );

    await user.click(screen.getByRole('button', { name: akMT('add') }));

    expect(await screen.findByText('This type is already held')).toBeInTheDocument();
  });

  it('says so when the value could not be saved', async () => {
    const user = userEvent.setup();
    const parameter = buildScanParameter({ name: 'username', value: 'tester' });

    open({ scanParameters: [parameter] });

    const field = await screen.findByLabelText('username');

    await user.clear(field);
    await user.type(field, 'someone');

    const reported = vi.spyOn(akNotify, 'error');

    server.use(
      http.put(`*/${DastAutomationEndpoints.scanParameter('*', '*')}`, () =>
        HttpResponse.json({ detail: 'The parameter is locked' }, { status: 400 })
      )
    );

    await user.click(screen.getByRole('button', { name: akMT('save') }));

    await waitFor(() => expect(reported).toHaveBeenCalledWith('The parameter is locked'));
  });

  it('withholds the removal of a default scenario', async () => {
    open({ openScenario: buildScanParameterGroup({ id: 5, name: 'Login', is_default: true }) });

    expect(await screen.findByRole('button', { name: akMT('delete') })).toBeDisabled();
  });
});
