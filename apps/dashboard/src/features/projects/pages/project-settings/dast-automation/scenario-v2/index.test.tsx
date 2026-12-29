import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DastAutomationEndpoints } from '@irene/api/services/dast-automation/endpoints';
import { SCENARIO_STEP_ACTIONS, SCENARIO_TYPES } from '@irene/api/services/dast-automation/types';
import { organizationStore } from '@irene/api/stores/organization';
import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';
import { akNotify } from '@irene/ui/notify';

import {
  buildOrganization,
  buildOrganizationMe,
  buildProject,
  buildScenarioDetail,
  buildScenarioRole,
  buildScenarioStep,
} from '@tests/factories';

import { DastScenarioV2Page } from '@/features/projects/pages/project-settings/dast-automation/scenario-v2';
import { mockDastAutomation, mockProject, type SentRequest } from '@tests/project-settings';
import { renderWithProviders } from '@tests/render';
import { server } from '@tests/server';

const PROJECT = buildProject({ id: 77, platform: ENUMS.PLATFORM.IOS });
const ROLE = buildScenarioRole({ id: 3, name: 'Admin' });

/** Opens one of the row's lists, which is drawn once the scenario itself has landed. */
const openList = async (user: ReturnType<typeof userEvent.setup>, selector: string) => {
  await waitFor(async () => {
    await user.click(document.querySelector(selector) as HTMLElement);

    expect(screen.getAllByRole('option').length).toBeGreaterThan(0);
  });
};

/** The last write the screen sent, which is what a save asserts on. */
const lastWrite = (sent: SentRequest[]) => sent.at(-1);

/** A login scenario, which is the only kind that is replayed as several people. */
const loginScenario = (roles = [ROLE], steps = [buildScenarioStep({ id: 9, role: ROLE.id })]) =>
  buildScenarioDetail({ id: 5, name: 'Login', type: SCENARIO_TYPES.LOGIN, roles, steps });

/** A scenario with one step, which is the smallest one that can be saved. */
const otherScenario = (steps = [buildScenarioStep({ id: 9, identifier: 'button_login' })]) =>
  buildScenarioDetail({ id: 5, name: 'Checkout', type: SCENARIO_TYPES.OTHER, steps });

/** Serves the screen and draws it, returning the writes it sends. */
const open = (detail = otherScenario(), onDeleted = vi.fn()) => {
  const sent = mockDastAutomation({ openScenarioDetail: detail, createdRoles: [ROLE] });

  renderWithProviders(
    <DastScenarioV2Page
      projectId={String(PROJECT.id)}
      scenarioId={String(detail.id)}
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

describe('one recorded DAST scenario', () => {
  it('draws the scenario’s frame while it is still loading', () => {
    open();

    expect(document.querySelector('[data-test-scenario-v2-skeleton]')).toBeInTheDocument();
  });

  it('names the open scenario', async () => {
    open();

    expect(await screen.findByText('Checkout')).toBeInTheDocument();
  });

  it('lists the steps the scenario holds', async () => {
    open();

    expect(await screen.findByDisplayValue('button_login')).toBeInTheDocument();
    expect(await screen.findByText('#1')).toBeInTheDocument();
  });

  it('says so when the scenario holds no steps', async () => {
    open(otherScenario([]));

    expect(await screen.findByText(akMT('noDataAvailable'))).toBeInTheDocument();
  });

  it('adds the first step of a scenario that holds none', async () => {
    const user = userEvent.setup();

    open(otherScenario([]));

    await user.click(await screen.findByRole('button', { name: /Steps/i }));
    await user.click(await screen.findByText(akMT('dastAutomation.stepActions.wait')));

    expect(await screen.findByText('#1')).toBeInTheDocument();
  });

  it('withholds the save until something is edited', async () => {
    open();

    expect(await screen.findByRole('button', { name: akMT('save') })).toBeDisabled();
  });

  it('offers the save once a step is edited', async () => {
    const user = userEvent.setup();

    open();

    await user.type(await screen.findByDisplayValue('button_login'), '_now');

    expect(screen.getByRole('button', { name: akMT('save') })).toBeEnabled();
  });

  it('sends the whole step list when the scenario is saved', async () => {
    const user = userEvent.setup();
    const sent = open();

    await user.type(await screen.findByDisplayValue('button_login'), '_now');
    await user.click(screen.getByRole('button', { name: akMT('save') }));

    await waitFor(() => expect(lastWrite(sent)?.url).toContain('steps/bulk_update'));

    expect(lastWrite(sent)?.body).toMatchObject({
      steps: [{ id: 9, identifier: 'button_login_now', role: null }],
    });
  });

  it('puts the saved steps back when the edit is reset', async () => {
    const user = userEvent.setup();

    open();

    await user.type(await screen.findByDisplayValue('button_login'), '_now');
    await user.click(screen.getByRole('button', { name: akMT('reset') }));

    expect(await screen.findByDisplayValue('button_login')).toBeInTheDocument();
  });

  it('refuses to save a step with no name', async () => {
    const user = userEvent.setup();
    const sent = open();

    await user.clear(await screen.findByDisplayValue('button_login'));
    await user.click(screen.getByRole('button', { name: akMT('save') }));

    await waitFor(() => expect(sent).toHaveLength(0));
  });

  it('adds one step', async () => {
    const user = userEvent.setup();

    open();

    await user.click(await screen.findByRole('button', { name: /Steps/i }));
    await user.click(await screen.findByText(akMT('dastAutomation.stepActions.wait')));

    expect(await screen.findByText('#2')).toBeInTheDocument();
  });

  it('closes the list of actions once one is picked', async () => {
    const user = userEvent.setup();

    open();

    await user.click(await screen.findByRole('button', { name: /Steps/i }));
    await user.click(await screen.findByText(akMT('dastAutomation.stepActions.wait')));

    await waitFor(() =>
      expect(document.querySelector('[data-test-scenario-v2-add-step-option]')).toBeNull()
    );
  });

  it('offers the unit of a timed step as a list rather than a label', async () => {
    const user = userEvent.setup();

    open();

    await user.click(await screen.findByRole('button', { name: /Steps/i }));
    await user.click(await screen.findByText(akMT('dastAutomation.stepActions.wait')));

    const unit = document.querySelector('[data-test-scenario-v2-step-unit]');

    expect(unit).toHaveAttribute('role', 'combobox');
    expect(unit).toHaveTextContent(akMT('dastAutomation.units.seconds'));
  });

  it('empties a masked value on focus, so a new one can be typed over it', async () => {
    const user = userEvent.setup();

    const step = buildScenarioStep({
      id: 9,
      action: SCENARIO_STEP_ACTIONS.ENTER_TEXT,
      value: 'hunter2',
      is_secure: true,
    });

    open(otherScenario([step]));

    const value = await screen.findByDisplayValue('hunter2');

    await user.click(value);

    expect(value).toHaveValue('');
  });

  it('puts a masked value back when the field is left untouched', async () => {
    const user = userEvent.setup();

    const step = buildScenarioStep({
      id: 9,
      action: SCENARIO_STEP_ACTIONS.ENTER_TEXT,
      value: 'hunter2',
      is_secure: true,
    });

    open(otherScenario([step]));

    const value = await screen.findByDisplayValue('hunter2');

    await user.click(value);
    await user.tab();

    await waitFor(() => expect(value).toHaveValue('hunter2'));
  });

  it('keeps what was typed over a masked value', async () => {
    const user = userEvent.setup();

    const step = buildScenarioStep({
      id: 9,
      action: SCENARIO_STEP_ACTIONS.ENTER_TEXT,
      value: 'hunter2',
      is_secure: true,
    });

    open(otherScenario([step]));

    const value = await screen.findByDisplayValue('hunter2');

    await user.click(value);
    await user.keyboard('correct horse');
    await user.tab();

    expect(value).toHaveValue('correct horse');
  });

  it('withholds the removal of a last remaining step', async () => {
    open();

    // The header's own removal comes first, so the step's is the second one.
    const controls = await screen.findAllByRole('button', { name: akMT('delete') });

    expect(controls[1]).toBeDisabled();
  });

  it('lists each role of a login scenario', async () => {
    open(
      buildScenarioDetail({
        id: 5,
        name: 'Login',
        type: SCENARIO_TYPES.LOGIN,
        roles: [ROLE],
        steps: [
          buildScenarioStep({
            id: 9,
            role: ROLE.id,
            identifier: 'email_id',
            action: SCENARIO_STEP_ACTIONS.ENTER_TEXT,
            value: 'someone@example.com',
          }),
        ],
      })
    );

    expect(await screen.findByText(akMT('admin'))).toBeInTheDocument();
    expect(await screen.findByDisplayValue('email_id')).toBeInTheDocument();
  });

  it('offers the login scenario a worked example', async () => {
    open(buildScenarioDetail({ id: 5, name: 'Login', type: SCENARIO_TYPES.LOGIN, roles: [ROLE] }));

    expect(
      await screen.findByRole('button', { name: akMT('dastAutomation.viewSample') })
    ).toBeInTheDocument();
  });

  it('draws the worked login as a table that is read rather than edited', async () => {
    const user = userEvent.setup();

    open(buildScenarioDetail({ id: 5, name: 'Login', type: SCENARIO_TYPES.LOGIN, roles: [ROLE] }));

    await user.click(
      await screen.findByRole('button', { name: akMT('dastAutomation.viewSample') })
    );

    await waitFor(() =>
      expect(document.querySelector('[data-test-scenario-v2-sample-notes]')).toBeTruthy()
    );

    expect(
      document.querySelectorAll('[data-test-scenario-v2-sample] [data-test-scenario-v2-step-row]')
        .length
    ).toBeGreaterThan(0);
  });

  it('withholds renaming the login scenario', async () => {
    open(buildScenarioDetail({ id: 5, name: 'Login', type: SCENARIO_TYPES.LOGIN, roles: [ROLE] }));

    expect(
      await screen.findByRole('button', { name: akMT('dastAutomation.editScenario') })
    ).toBeDisabled();
  });

  it('asks before a role and its steps are removed', async () => {
    const user = userEvent.setup();

    open(
      buildScenarioDetail({
        id: 5,
        name: 'Login',
        type: SCENARIO_TYPES.LOGIN,
        roles: [ROLE],
        steps: [
          buildScenarioStep({
            id: 9,
            role: ROLE.id,
            identifier: 'email_id',
            action: SCENARIO_STEP_ACTIONS.ENTER_TEXT,
          }),
        ],
      })
    );

    await screen.findByText(akMT('admin'));

    // A login scenario cannot itself be removed, so the role's control is the first.
    const controls = screen.getAllByRole('button', { name: akMT('delete') });

    await user.click(controls[0] as HTMLElement);

    const dialog = await screen.findByRole('dialog');

    // The role is named in the question, so the reader knows which one goes.
    expect(within(dialog).getByText(akMT('admin'))).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: akMT('cancel') }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    expect(screen.getByText(akMT('admin'))).toBeInTheDocument();
  });

  it('removes the role once the removal is confirmed', async () => {
    const user = userEvent.setup();

    open(
      buildScenarioDetail({
        id: 5,
        name: 'Login',
        type: SCENARIO_TYPES.LOGIN,
        roles: [ROLE],
        steps: [
          buildScenarioStep({
            id: 9,
            role: ROLE.id,
            identifier: 'email_id',
            action: SCENARIO_STEP_ACTIONS.ENTER_TEXT,
          }),
        ],
      })
    );

    await screen.findByText(akMT('admin'));

    await user.click(screen.getAllByRole('button', { name: akMT('delete') })[0] as HTMLElement);

    const dialog = await screen.findByRole('dialog');

    await user.click(within(dialog).getByRole('button', { name: akMT('delete') }));

    await waitFor(() => expect(screen.queryByText(akMT('admin'))).not.toBeInTheDocument());
  });

  it('writes the removal of the last role without waiting for a save', async () => {
    const user = userEvent.setup();

    const sent = open(
      buildScenarioDetail({
        id: 5,
        name: 'Login',
        type: SCENARIO_TYPES.LOGIN,
        roles: [ROLE],
        steps: [
          buildScenarioStep({
            id: 9,
            role: ROLE.id,
            identifier: 'email_id',
            action: SCENARIO_STEP_ACTIONS.ENTER_TEXT,
          }),
        ],
      })
    );

    await screen.findByText(akMT('admin'));

    await user.click(screen.getAllByRole('button', { name: akMT('delete') })[0] as HTMLElement);

    const dialog = await screen.findByRole('dialog');

    await user.click(within(dialog).getByRole('button', { name: akMT('delete') }));

    await waitFor(() => expect(lastWrite(sent)?.method).toBe('DELETE'));

    expect(lastWrite(sent)?.url).toContain(`/roles/${ROLE.id}`);
  });

  it('draws the empty state once the last role is removed', async () => {
    const user = userEvent.setup();

    open(
      buildScenarioDetail({
        id: 5,
        name: 'Login',
        type: SCENARIO_TYPES.LOGIN,
        roles: [ROLE],
        steps: [
          buildScenarioStep({
            id: 9,
            role: ROLE.id,
            identifier: 'email_id',
            action: SCENARIO_STEP_ACTIONS.ENTER_TEXT,
          }),
        ],
      })
    );

    await screen.findByText(akMT('admin'));

    await user.click(screen.getAllByRole('button', { name: akMT('delete') })[0] as HTMLElement);

    const dialog = await screen.findByRole('dialog');

    await user.click(within(dialog).getByRole('button', { name: akMT('delete') }));

    await waitFor(() =>
      expect(document.querySelector('[data-test-scenario-v2-empty]')).toBeInTheDocument()
    );

    // Nothing is left to save, so the footer goes with the last role.
    expect(document.querySelector('[data-test-scenario-v2-footer]')).not.toBeInTheDocument();
  });

  it('renames a role once the new name is saved', async () => {
    const user = userEvent.setup();

    const sent = open(loginScenario());

    await screen.findByText(akMT('admin'));

    await user.click(document.querySelector('[data-test-scenario-v2-role-rename]') as HTMLElement);

    const field = await screen.findByLabelText(akMT('newUserRole'));

    await user.clear(field);
    await user.type(field, 'Manager');

    await user.click(
      document.querySelector('[data-test-scenario-v2-role-rename-save]') as HTMLElement
    );

    await user.click(screen.getByRole('button', { name: akMT('save') }));

    await waitFor(() => expect(lastWrite(sent)?.method).toBe('PUT'));

    expect(sent.some((write) => (write.body as { name?: string })?.name === 'Manager')).toBe(true);
  });

  it('keeps the role’s name where the rename is cancelled', async () => {
    const user = userEvent.setup();

    open(loginScenario());

    await screen.findByText(akMT('admin'));

    await user.click(document.querySelector('[data-test-scenario-v2-role-rename]') as HTMLElement);

    const field = await screen.findByLabelText(akMT('newUserRole'));

    await user.clear(field);
    await user.type(field, 'Manager');

    await user.click(
      document.querySelector('[data-test-scenario-v2-role-rename-cancel]') as HTMLElement
    );

    expect(await screen.findByText(akMT('admin'))).toBeInTheDocument();
  });

  it('keeps the role’s name where the new one is nothing but spaces', async () => {
    const user = userEvent.setup();

    open(loginScenario());

    await screen.findByText(akMT('admin'));

    await user.click(document.querySelector('[data-test-scenario-v2-role-rename]') as HTMLElement);

    await user.clear(await screen.findByLabelText(akMT('newUserRole')));

    await user.click(
      document.querySelector('[data-test-scenario-v2-role-rename-save]') as HTMLElement
    );

    expect(await screen.findByText(akMT('admin'))).toBeInTheDocument();
  });

  it('adds a role to a login scenario', async () => {
    const user = userEvent.setup();

    open(loginScenario());

    await screen.findByText(akMT('admin'));

    await user.click(await screen.findByRole('button', { name: akMT('newUserRole') }));

    expect(await screen.findByText('User Role #2')).toBeInTheDocument();
  });

  it('writes a role added to a login scenario, and its first step, when the scenario is saved', async () => {
    const user = userEvent.setup();

    const detail = loginScenario();

    const sent = mockDastAutomation({
      openScenarioDetail: detail,
      createdRoles: [ROLE, buildScenarioRole({ id: 4, name: 'User Role #2' })],
    });

    renderWithProviders(
      <DastScenarioV2Page
        projectId={String(PROJECT.id)}
        scenarioId={String(detail.id)}
        onDeleted={vi.fn()}
      />
    );

    await screen.findByText(akMT('admin'));

    await user.click(await screen.findByRole('button', { name: akMT('newUserRole') }));

    await screen.findByText('User Role #2');

    await user.click(
      document.querySelectorAll('[data-test-scenario-v2-step-identifier]')[1] as HTMLElement
    );

    await user.keyboard('button_login');

    await user.click(screen.getByRole('button', { name: akMT('save') }));

    await waitFor(() =>
      expect(sent.some((write) => write.url.includes('role/bulk_create'))).toBe(true)
    );

    await waitFor(() =>
      expect(sent.some((write) => write.url.includes('steps/bulk_update'))).toBe(true)
    );
  });

  it('takes a role that was never saved out of the draft without writing', async () => {
    const user = userEvent.setup();

    const sent = open(loginScenario());

    await screen.findByText(akMT('admin'));

    await user.click(await screen.findByRole('button', { name: akMT('newUserRole') }));

    await screen.findByText('User Role #2');

    const removals = document.querySelectorAll('[data-test-scenario-v2-role-delete]');

    await user.click(removals[1] as HTMLElement);

    await user.click(
      document.querySelector('[data-test-scenario-v2-role-delete-confirm]') as HTMLElement
    );

    await waitFor(() => expect(screen.queryByText('User Role #2')).not.toBeInTheDocument());

    expect(lastWrite(sent)).toBeUndefined();
  });

  it('says so when the scenario could not be saved', async () => {
    const user = userEvent.setup();

    open();

    await user.type(await screen.findByDisplayValue('button_login'), '_now');

    const reported = vi.spyOn(akNotify, 'error');

    server.use(
      http.put(`*/${DastAutomationEndpoints.scenarioSteps('*', '*')}`, () =>
        HttpResponse.json({ detail: 'The scenario is locked' }, { status: 400 })
      )
    );

    await user.click(screen.getByRole('button', { name: akMT('save') }));

    await waitFor(() => expect(reported).toHaveBeenCalledWith('The scenario is locked'));
  });

  it('drops a step’s complaint once what it was about is typed', async () => {
    const user = userEvent.setup();

    const sent = open();

    const field = await screen.findByDisplayValue('button_login');

    await user.clear(field);
    await user.click(screen.getByRole('button', { name: akMT('save') }));

    expect(lastWrite(sent)).toBeUndefined();

    await user.type(field, 'button_submit');
    await user.click(screen.getByRole('button', { name: akMT('save') }));

    await waitFor(() => expect(lastWrite(sent)?.url).toContain('steps/bulk_update'));
  });

  it('removes one step of several', async () => {
    const user = userEvent.setup();

    open(
      otherScenario([
        buildScenarioStep({ id: 9, order: 1, identifier: 'button_login' }),
        buildScenarioStep({ id: 10, order: 2, identifier: 'button_submit' }),
      ])
    );

    await screen.findByDisplayValue('button_submit');

    const [, second] = document.querySelectorAll('[data-test-scenario-v2-step-delete]');

    await user.click(second as HTMLElement);

    await waitFor(() =>
      expect(screen.queryByDisplayValue('button_submit')).not.toBeInTheDocument()
    );
  });

  it('moves a step to where it was dropped', async () => {
    open(
      otherScenario([
        buildScenarioStep({ id: 9, order: 1, identifier: 'button_login' }),
        buildScenarioStep({ id: 10, order: 2, identifier: 'button_submit' }),
      ])
    );

    await screen.findByDisplayValue('button_submit');

    const [first] = document.querySelectorAll('[data-test-scenario-v2-step-row]');
    const [, secondHandle] = document.querySelectorAll('[data-test-scenario-v2-step-handle]');

    // The handle starts the drag, where the row is what a step is dropped on.
    fireEvent.dragStart(secondHandle as HTMLElement);
    fireEvent.dragOver(first as HTMLElement);
    fireEvent.drop(first as HTMLElement);

    await waitFor(() => {
      const names = [...document.querySelectorAll('[data-test-scenario-v2-step-identifier]')].map(
        (field) => (field as HTMLInputElement).value
      );

      expect(names).toStrictEqual(['button_submit', 'button_login']);
    });
  });

  it('drops the marker when a dragged step is taken off the row and let go', async () => {
    open(
      otherScenario([
        buildScenarioStep({ id: 9, order: 1, identifier: 'button_login' }),
        buildScenarioStep({ id: 10, order: 2, identifier: 'button_submit' }),
      ])
    );

    await screen.findByDisplayValue('button_submit');

    const [first] = document.querySelectorAll('[data-test-scenario-v2-step-row]');
    const [, secondHandle] = document.querySelectorAll('[data-test-scenario-v2-step-handle]');

    fireEvent.dragStart(secondHandle as HTMLElement);
    fireEvent.dragOver(first as HTMLElement);
    fireEvent.dragLeave(first as HTMLElement);
    fireEvent.dragEnd(secondHandle as HTMLElement);

    const names = [...document.querySelectorAll('[data-test-scenario-v2-step-identifier]')].map(
      (field) => (field as HTMLInputElement).value
    );

    expect(names).toStrictEqual(['button_login', 'button_submit']);
  });

  it('changes one step and leaves its neighbour as it was', async () => {
    const user = userEvent.setup();

    open(
      otherScenario([
        buildScenarioStep({ id: 9, order: 1, identifier: 'button_login' }),
        buildScenarioStep({ id: 10, order: 2, identifier: 'button_submit' }),
      ])
    );

    await user.type(await screen.findByDisplayValue('button_login'), '_now');

    expect(screen.getByDisplayValue('button_login_now')).toBeInTheDocument();
    expect(screen.getByDisplayValue('button_submit')).toBeInTheDocument();
  });

  it('leaves the order alone where a step is dropped on itself', async () => {
    open(
      otherScenario([
        buildScenarioStep({ id: 9, order: 1, identifier: 'button_login' }),
        buildScenarioStep({ id: 10, order: 2, identifier: 'button_submit' }),
      ])
    );

    await screen.findByDisplayValue('button_submit');

    const [firstRow] = document.querySelectorAll('[data-test-scenario-v2-step-row]');
    const [firstHandle] = document.querySelectorAll('[data-test-scenario-v2-step-handle]');

    fireEvent.dragStart(firstHandle as HTMLElement);
    fireEvent.drop(firstRow as HTMLElement);

    expect(screen.getByRole('button', { name: akMT('save') })).toBeDisabled();
  });

  it('asks where a one-time code is read from, beside what the step acts on', async () => {
    open(
      buildScenarioDetail({
        id: 5,
        name: 'OTP',
        steps: [buildScenarioStep({ id: 9, action: SCENARIO_STEP_ACTIONS.FETCH_OTP, value: '' })],
      })
    );

    await waitFor(() =>
      expect(document.querySelector('[data-test-scenario-v2-otp-source]')).toBeInTheDocument()
    );

    // The source stands in place of the name field, which is what the step acts on.
    expect(
      document.querySelector('[data-test-scenario-v2-step-identifier]')
    ).not.toBeInTheDocument();
  });

  it('keeps an app the reader names themselves chosen before its id is typed', async () => {
    const user = userEvent.setup();

    open(
      buildScenarioDetail({
        id: 5,
        name: 'OTP',
        steps: [buildScenarioStep({ id: 9, action: SCENARIO_STEP_ACTIONS.FETCH_OTP, value: '' })],
      })
    );

    await waitFor(() =>
      expect(document.querySelector('[data-test-scenario-v2-otp-source]')).toBeInTheDocument()
    );

    await user.click(document.querySelector('[data-test-scenario-v2-otp-source]') as HTMLElement);

    await user.click(
      await screen.findByRole('option', { name: akMT('dastAutomation.otpApps.other') })
    );

    expect(document.querySelector('[data-test-scenario-v2-otp-source]')).toHaveTextContent(
      'Other app'
    );

    // The choice is what puts the field for the app's own id on the row.
    expect(document.querySelector('[data-test-scenario-v2-otp-app]')).toBeInTheDocument();
  });

  it('offers what a checkbox is left as when the step checks one', async () => {
    const user = userEvent.setup();

    const sent = open(
      otherScenario([
        buildScenarioStep({
          id: 9,
          identifier: 'terms',
          action: SCENARIO_STEP_ACTIONS.CHECK,
          value: 'true',
        }),
      ])
    );

    await user.click(
      (await screen.findByText(akMT('dastAutomation.checkOptions.checked'))).closest(
        '[data-slot="select-trigger"]'
      ) as HTMLElement
    );

    await user.click(
      await screen.findByRole('option', { name: akMT('dastAutomation.checkOptions.unchecked') })
    );

    await user.click(screen.getByRole('button', { name: akMT('save') }));

    await waitFor(() =>
      expect(lastWrite(sent)?.body).toMatchObject({
        steps: [expect.objectContaining({ value: 'false' })],
      })
    );
  });

  it('offers the directions a swipe can take', async () => {
    const user = userEvent.setup();

    const sent = open(
      otherScenario([
        buildScenarioStep({
          id: 9,
          identifier: 'carousel',
          action: SCENARIO_STEP_ACTIONS.SWIPE,
          value: 'up',
        }),
      ])
    );

    await user.click(
      (await screen.findByText(akMT('dastAutomation.directions.up'))).closest(
        '[data-slot="select-trigger"]'
      ) as HTMLElement
    );

    await user.click(
      await screen.findByRole('option', { name: akMT('dastAutomation.directions.left') })
    );

    await user.click(screen.getByRole('button', { name: akMT('save') }));

    await waitFor(() =>
      expect(lastWrite(sent)?.body).toMatchObject({
        steps: [expect.objectContaining({ value: 'left' })],
      })
    );
  });

  it('names the unit a wait is counted in', async () => {
    open(
      otherScenario([
        buildScenarioStep({
          id: 9,
          identifier: 'spinner',
          action: SCENARIO_STEP_ACTIONS.WAIT,
          value: '5',
        }),
      ])
    );

    expect(await screen.findByText(akMT('dastAutomation.units.seconds'))).toBeInTheDocument();
    expect(await screen.findByDisplayValue('5')).toBeInTheDocument();
  });

  it('moves a step to another action, which asks for the name again', async () => {
    const user = userEvent.setup();

    const sent = open();

    await openList(user, '[data-test-scenario-v2-step-action]');

    await user.click(
      await screen.findByRole('option', { name: akMT('dastAutomation.stepActions.longPress') })
    );

    await user.type(
      document.querySelector('[data-test-scenario-v2-step-identifier]') as HTMLElement,
      'button_login'
    );

    await user.click(screen.getByRole('button', { name: akMT('save') }));

    await waitFor(() =>
      expect(lastWrite(sent)?.body).toMatchObject({
        steps: [
          expect.objectContaining({
            action: SCENARIO_STEP_ACTIONS.LONG_PRESS,
            value: '1000',
          }),
        ],
      })
    );
  });

  it('asks for a bundle id once an app the reader names is picked', async () => {
    const user = userEvent.setup();

    open(
      otherScenario([
        buildScenarioStep({ id: 9, action: SCENARIO_STEP_ACTIONS.FETCH_OTP, value: '' }),
      ])
    );

    await openList(user, '[data-test-scenario-v2-otp-source]');

    await user.click(
      await screen.findByRole('option', { name: akMT('dastAutomation.otpApps.other') })
    );

    expect(
      await screen.findByPlaceholderText(akMT('dastAutomation.stepPlaceholders.otpAppId'))
    ).toBeInTheDocument();
  });

  it('masks the setup key of an authenticator as it is typed', async () => {
    const user = userEvent.setup();

    open(
      otherScenario([
        buildScenarioStep({ id: 9, action: SCENARIO_STEP_ACTIONS.FETCH_OTP, value: '' }),
      ])
    );

    await openList(user, '[data-test-scenario-v2-otp-source]');

    await user.click(
      await screen.findByRole('option', {
        name: akMT('dastAutomation.otpSources.authenticatorKey'),
      })
    );

    expect(
      await screen.findByPlaceholderText(akMT('dastAutomation.stepPlaceholders.authenticatorKey'))
    ).toHaveAttribute('type', 'password');
  });

  it('saves the instructions written beside a known app', async () => {
    const user = userEvent.setup();

    const sent = open(
      otherScenario([
        buildScenarioStep({
          id: 9,
          action: SCENARIO_STEP_ACTIONS.FETCH_OTP,
          value: 'com.apple.MobileSMS',
          metadata: { source: 'app' },
        }),
      ])
    );

    await user.type(
      await screen.findByPlaceholderText(akMT('dastAutomation.stepPlaceholders.otpNote')),
      'Read the newest message'
    );

    await user.click(screen.getByRole('button', { name: akMT('save') }));

    await waitFor(() =>
      expect(lastWrite(sent)?.body).toMatchObject({
        steps: [
          expect.objectContaining({ metadata: { source: 'app', note: 'Read the newest message' } }),
        ],
      })
    );
  });

  it('empties a masked value as it is focused, so a new one can be typed', async () => {
    const user = userEvent.setup();

    open(
      otherScenario([
        buildScenarioStep({
          id: 9,
          identifier: 'password',
          action: SCENARIO_STEP_ACTIONS.ENTER_TEXT,
          value: 'held',
          is_secure: true,
        }),
      ])
    );

    const field = await screen.findByDisplayValue('held');

    await user.click(field);

    expect(field).toHaveValue('');
  });

  it('puts a masked value back when it is left untyped', async () => {
    const user = userEvent.setup();

    open(
      otherScenario([
        buildScenarioStep({
          id: 9,
          identifier: 'password',
          action: SCENARIO_STEP_ACTIONS.ENTER_TEXT,
          value: 'held',
          is_secure: true,
        }),
      ])
    );

    const field = await screen.findByDisplayValue('held');

    await user.click(field);
    await user.tab();

    await waitFor(() => expect(field).toHaveValue('held'));
  });

  it('masks a saved step that holds typed text', async () => {
    const user = userEvent.setup();

    const sent = open(
      otherScenario([
        buildScenarioStep({
          id: 9,
          identifier: 'password',
          action: SCENARIO_STEP_ACTIONS.ENTER_TEXT,
          value: 'held',
          is_secure: false,
        }),
      ])
    );

    await user.click(
      await screen.findByRole('button', { name: akMT('dastAutomation.clickToMask') })
    );

    await waitFor(() => expect(lastWrite(sent)?.body).toMatchObject({ is_secure: true }));
  });

  it('withholds the masking of a step that was never typed into', async () => {
    open();

    await waitFor(() =>
      expect(document.querySelector('[data-test-scenario-v2-step-mask]')).toBeDisabled()
    );
  });

  it('renames the scenario once the new name is saved', async () => {
    const user = userEvent.setup();

    const sent = open(otherScenario());

    await user.click(
      await screen.findByRole('button', { name: akMT('dastAutomation.editScenario') })
    );

    const field = await screen.findByLabelText(akMT('scenario'));

    await user.clear(field);
    await user.type(field, 'Checkout v2');

    await user.click(screen.getByRole('button', { name: akMT('save') }));

    await waitFor(() => expect(lastWrite(sent)?.body).toMatchObject({ name: 'Checkout v2' }));
  });

  it('withholds the rename while the new name is empty', async () => {
    const user = userEvent.setup();

    open(otherScenario());

    await user.click(
      await screen.findByRole('button', { name: akMT('dastAutomation.editScenario') })
    );

    await user.clear(await screen.findByLabelText(akMT('scenario')));

    expect(document.querySelector('[data-test-scenario-v2-edit-save]')).toBeDisabled();
  });

  it('closes the rename without writing when it is cancelled', async () => {
    const user = userEvent.setup();

    const sent = open(otherScenario());

    await user.click(
      await screen.findByRole('button', { name: akMT('dastAutomation.editScenario') })
    );

    await user.click(document.querySelector('[data-test-scenario-v2-edit-cancel]') as HTMLElement);

    await waitFor(() =>
      expect(document.querySelector('[data-test-scenario-v2-edit-modal]')).not.toBeInTheDocument()
    );

    expect(lastWrite(sent)).toBeUndefined();
  });

  it('switches the scenario on', async () => {
    const user = userEvent.setup();

    const sent = open(
      buildScenarioDetail({ id: 5, name: 'Checkout', type: SCENARIO_TYPES.OTHER, is_active: false })
    );

    await user.click(await screen.findByRole('switch', { name: 'Checkout' }));

    await waitFor(() => expect(lastWrite(sent)?.body).toMatchObject({ is_active: true }));
  });

  it('keeps the scenario when the removal is cancelled', async () => {
    const user = userEvent.setup();

    const sent = open(otherScenario());

    await screen.findByRole('button', { name: akMT('dastAutomation.editScenario') });

    await user.click(document.querySelector('[data-test-scenario-v2-delete]') as HTMLElement);

    await user.click(
      document.querySelector('[data-test-scenario-v2-delete-cancel]') as HTMLElement
    );

    await waitFor(() =>
      expect(document.querySelector('[data-test-scenario-v2-delete-modal]')).not.toBeInTheDocument()
    );

    expect(lastWrite(sent)).toBeUndefined();
  });

  it('withholds the removal of the login scenario, which is the system’s own', async () => {
    open(loginScenario());

    await screen.findByText(akMT('admin'));

    expect(document.querySelector('[data-test-scenario-v2-delete]')).not.toBeInTheDocument();
  });

  it('leaves the rename undone when its dialog is dismissed', async () => {
    const user = userEvent.setup();

    const sent = open(otherScenario());

    await user.click(
      await screen.findByRole('button', { name: akMT('dastAutomation.editScenario') })
    );

    await user.keyboard('{Escape}');

    await waitFor(() =>
      expect(document.querySelector('[data-test-scenario-v2-edit-modal]')).not.toBeInTheDocument()
    );

    expect(lastWrite(sent)).toBeUndefined();
  });

  it('leaves the scenario in place when its removal dialog is dismissed', async () => {
    const user = userEvent.setup();
    const onDeleted = vi.fn();

    open(otherScenario(), onDeleted);

    await screen.findByRole('button', { name: akMT('dastAutomation.editScenario') });

    await user.click(document.querySelector('[data-test-scenario-v2-delete]') as HTMLElement);
    await user.keyboard('{Escape}');

    await waitFor(() =>
      expect(document.querySelector('[data-test-scenario-v2-delete-modal]')).not.toBeInTheDocument()
    );

    expect(onDeleted).not.toHaveBeenCalled();
  });

  it('says so when the rename could not be saved', async () => {
    const user = userEvent.setup();

    open(otherScenario());

    await user.click(
      await screen.findByRole('button', { name: akMT('dastAutomation.editScenario') })
    );

    const field = await screen.findByLabelText(akMT('scenario'));

    await user.clear(field);
    await user.type(field, 'Checkout v2');

    const reported = vi.spyOn(akNotify, 'error');

    server.use(
      http.put(`*/${DastAutomationEndpoints.scenario('*', '*')}`, () =>
        HttpResponse.json({ detail: 'The scenario is locked' }, { status: 400 })
      )
    );

    await user.click(screen.getByRole('button', { name: akMT('save') }));

    await waitFor(() => expect(reported).toHaveBeenCalledWith('The scenario is locked'));
  });

  it('says so when the scenario could not be removed', async () => {
    const user = userEvent.setup();
    const onDeleted = vi.fn();

    open(otherScenario(), onDeleted);

    await screen.findByRole('button', { name: akMT('dastAutomation.editScenario') });

    const reported = vi.spyOn(akNotify, 'error');

    server.use(
      http.delete(`*/${DastAutomationEndpoints.scenario('*', '*')}`, () =>
        HttpResponse.json({ detail: 'The scenario is in use' }, { status: 400 })
      )
    );

    await user.click(document.querySelector('[data-test-scenario-v2-delete]') as HTMLElement);

    await user.click(
      document.querySelector('[data-test-scenario-v2-delete-confirm]') as HTMLElement
    );

    await waitFor(() => expect(reported).toHaveBeenCalledWith('The scenario is in use'));

    expect(onDeleted).not.toHaveBeenCalled();
  });

  it('says so when a role could not be removed', async () => {
    const user = userEvent.setup();

    open(loginScenario());

    await screen.findByText(akMT('admin'));

    const reported = vi.spyOn(akNotify, 'error');

    server.use(
      http.delete(`*/${DastAutomationEndpoints.scenarioRole('*', '*', '*')}`, () =>
        HttpResponse.json({ detail: 'The role is in use' }, { status: 400 })
      )
    );

    await user.click(document.querySelector('[data-test-scenario-v2-role-delete]') as HTMLElement);

    await user.click(
      document.querySelector('[data-test-scenario-v2-role-delete-confirm]') as HTMLElement
    );

    await waitFor(() => expect(reported).toHaveBeenCalledWith('The role is in use'));
  });

  it('says so when a step could not be masked', async () => {
    const user = userEvent.setup();

    open(
      otherScenario([
        buildScenarioStep({
          id: 9,
          identifier: 'password',
          action: SCENARIO_STEP_ACTIONS.ENTER_TEXT,
          value: 'held',
          is_secure: false,
        }),
      ])
    );

    const control = await screen.findByRole('button', { name: akMT('dastAutomation.clickToMask') });

    const reported = vi.spyOn(akNotify, 'error');

    server.use(
      http.patch(`*/${DastAutomationEndpoints.scenarioStep('*', '*', '*')}`, () =>
        HttpResponse.json({ detail: 'The step is locked' }, { status: 400 })
      )
    );

    await user.click(control);

    await waitFor(() => expect(reported).toHaveBeenCalledWith('The step is locked'));
  });

  it('leaves the screen once the scenario is removed', async () => {
    const user = userEvent.setup();
    const onDeleted = vi.fn();

    open(otherScenario(), onDeleted);

    const controls = await screen.findAllByRole('button', { name: akMT('delete') });

    await user.click(controls[0] as HTMLElement);
    await user.click(await screen.findByRole('button', { name: akMT('yesDelete') }));

    await waitFor(() => expect(onDeleted).toHaveBeenCalled());
  });
});
