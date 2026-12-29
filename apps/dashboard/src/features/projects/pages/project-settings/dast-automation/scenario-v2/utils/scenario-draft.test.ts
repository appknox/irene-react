import { describe, expect, it } from 'vitest';

import { SCENARIO_STEP_ACTIONS } from '@irene/api/services/dast-automation/types';
import { buildScenarioDetail, buildScenarioRole, buildScenarioStep } from '@tests/factories';

import { buildActionChange, buildStep, toScenarioDraft, type DraftStep } from './scenario-draft';
import { configForAction } from './step-actions';

const configForStep = (action: number) => {
  const config = configForAction(action);

  if (!config) {
    throw new Error(`No config for action ${action}`);
  }

  return config;
};

const stepOf = (action: number, overrides: Partial<DraftStep> = {}): DraftStep => ({
  ...buildStep(configForStep(action), null, []),
  ...overrides,
});

describe('changing a step’s action', () => {
  it('replaces the value with the one the new action starts from', () => {
    const step = stepOf(SCENARIO_STEP_ACTIONS.SELECT, { value: 'test' });

    expect(buildActionChange(step, configForStep(SCENARIO_STEP_ACTIONS.TAP), [step])).toMatchObject(
      {
        action: SCENARIO_STEP_ACTIONS.TAP,
        value: '1',
      }
    );
  });

  it('empties the value where the new action starts from nothing', () => {
    const step = stepOf(SCENARIO_STEP_ACTIONS.TAP, { value: '3' });

    expect(
      buildActionChange(step, configForStep(SCENARIO_STEP_ACTIONS.FETCH_OTP), [step]).value
    ).toBe('');
  });

  it('replaces the metadata, so the source left behind is not carried over', () => {
    const step = stepOf(SCENARIO_STEP_ACTIONS.FETCH_OTP, {
      metadata: { source: 'authenticator_key', note: 'read it from the vault' },
    });

    expect(
      buildActionChange(step, configForStep(SCENARIO_STEP_ACTIONS.TAP), [step]).metadata
    ).toEqual({});
  });

  it('unmasks the step, because the mask belongs to the value being replaced', () => {
    const step = stepOf(SCENARIO_STEP_ACTIONS.ENTER_TEXT, { isSecure: true, value: 'hunter2' });

    expect(buildActionChange(step, configForStep(SCENARIO_STEP_ACTIONS.TAP), [step]).isSecure).toBe(
      false
    );
  });

  it('names a step that becomes Fetch OTP, skipping the names already taken', () => {
    const taken = stepOf(SCENARIO_STEP_ACTIONS.FETCH_OTP, { identifier: 'Verification code' });
    const step = stepOf(SCENARIO_STEP_ACTIONS.TAP);

    expect(
      buildActionChange(step, configForStep(SCENARIO_STEP_ACTIONS.FETCH_OTP), [taken, step])
        .identifier
    ).toBe('Verification code 2');
  });

  it('drops the name Fetch OTP gave the step when it stops being one', () => {
    const step = stepOf(SCENARIO_STEP_ACTIONS.FETCH_OTP, { identifier: 'Verification code' });

    expect(
      buildActionChange(step, configForStep(SCENARIO_STEP_ACTIONS.TAP), [step]).identifier
    ).toBe('');
  });

  it('keeps a name the reader typed when the step stops being Fetch OTP', () => {
    const step = stepOf(SCENARIO_STEP_ACTIONS.FETCH_OTP, { identifier: 'Login code' });

    expect(
      buildActionChange(step, configForStep(SCENARIO_STEP_ACTIONS.TAP), [step]).identifier
    ).toBe('Login code');
  });

  it('clears the name of a step that was never Fetch OTP', () => {
    const step = stepOf(SCENARIO_STEP_ACTIONS.SELECT, { identifier: 'Submit' });

    expect(
      buildActionChange(step, configForStep(SCENARIO_STEP_ACTIONS.TAP), [step]).identifier
    ).toBe('');
  });
});

describe('toScenarioDraft', () => {
  it('holds the steps in the order the server numbered them', () => {
    const detail = buildScenarioDetail({
      id: 5,
      roles: [],
      steps: [
        buildScenarioStep({ id: 2, order: 2, identifier: 'second' }),
        buildScenarioStep({ id: 1, order: 1, identifier: 'first' }),
      ],
    });

    expect(toScenarioDraft(detail).steps.map((step) => step.identifier)).toStrictEqual([
      'first',
      'second',
    ]);
  });

  it('hands a step that belongs to no role a role of none', () => {
    const detail = buildScenarioDetail({
      id: 5,
      roles: [],
      steps: [buildScenarioStep({ id: 1, role: null })],
    });

    expect(toScenarioDraft(detail).steps[0]?.roleKey).toBeNull();
  });

  it('ties a step to the role it belongs to, and holds the role by name', () => {
    const role = buildScenarioRole({ id: 3, name: 'Admin' });

    const detail = buildScenarioDetail({
      id: 5,
      roles: [role],
      steps: [buildScenarioStep({ id: 1, role: role.id })],
    });

    const draft = toScenarioDraft(detail);

    expect(draft.roles).toStrictEqual([{ key: 'role-3', id: 3, name: 'Admin' }]);
    expect(draft.steps[0]?.roleKey).toBe('role-3');
  });

  it('holds a step that carries no extras as carrying none', () => {
    const detail = buildScenarioDetail({
      id: 5,
      roles: [],
      steps: [buildScenarioStep({ id: 1, metadata: undefined })],
    });

    expect(toScenarioDraft(detail).steps[0]?.metadata).toStrictEqual({});
  });
});

describe('buildStep', () => {
  it('numbers a step after the ones already beside it', () => {
    const siblings = [stepOf(SCENARIO_STEP_ACTIONS.TAP)];

    expect(buildStep(configForStep(SCENARIO_STEP_ACTIONS.TAP), null, siblings).order).toBe(2);
  });

  it('names a Fetch OTP step itself, past the names already taken', () => {
    const taken = [
      stepOf(SCENARIO_STEP_ACTIONS.FETCH_OTP, { identifier: 'Verification code' }),
      stepOf(SCENARIO_STEP_ACTIONS.TAP, { identifier: 'Verification code 2' }),
    ];

    expect(buildStep(configForStep(SCENARIO_STEP_ACTIONS.FETCH_OTP), null, taken).identifier).toBe(
      'Verification code 2'
    );
  });

  it('leaves every other step to be named by the reader', () => {
    expect(buildStep(configForStep(SCENARIO_STEP_ACTIONS.TAP), 'role-3', []).identifier).toBe('');

    expect(buildStep(configForStep(SCENARIO_STEP_ACTIONS.TAP), 'role-3', []).roleKey).toBe(
      'role-3'
    );
  });
});
