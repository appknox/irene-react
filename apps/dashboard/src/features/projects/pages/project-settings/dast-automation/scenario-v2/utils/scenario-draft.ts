import { SCENARIO_STEP_ACTIONS } from '@irene/api/services/dast-automation/types';

import type {
  ApiScenarioDetail,
  ApiScenarioStepMetadata,
  ApiScenarioStepRequest,
} from '@irene/api/services/dast-automation';

import {
  configForAction,
  isAutoOtpIdentifier,
  otpIdentifierFor,
  type StepActionConfig,
} from './step-actions';

/** A login scenario is replayed as at most this many people. */
export const MAX_LOGIN_ROLES = 3;

/** One role or step may not hold more steps than this. */
export const MAX_STEPS = 10;

/**
 * One role as the screen holds it.
 *
 * `key` is this screen's own handle on the role, which a role that was never
 * saved also needs. `id` is what the server knows it as, absent until it is.
 */
export interface DraftRole {
  key: string;
  id: number | null;
  name: string;
}

/** One step as the screen holds it, with the same handle a role carries. */
export interface DraftStep {
  key: string;
  id: number | null;
  roleKey: string | null;
  order: number;
  action: number;
  identifier: string;
  value: string;
  isSecure: boolean;
  metadata: ApiScenarioStepMetadata;
}

/** What the screen holds while it is being edited. */
export interface ScenarioDraft {
  roles: DraftRole[];
  steps: DraftStep[];
}

let nextKey = 0;

/**
 * Mints a handle for a role or step the server has not seen.
 *
 * @returns A value no other draft record carries.
 */
export function nextDraftKey() {
  nextKey += 1;

  return `draft-${nextKey}`;
}

/**
 * Reads the server's scenario into the shape the screen edits.
 *
 * @param detail - The scenario as the server sent it.
 * @returns The draft to start from.
 */
export function toScenarioDraft(detail: ApiScenarioDetail): ScenarioDraft {
  const roles = detail.roles.map((role) => ({
    key: `role-${role.id}`,
    id: role.id,
    name: role.name,
  }));

  const steps = [...detail.steps]
    .sort((left, right) => left.order - right.order)
    .map((step) => ({
      key: `step-${step.id}`,
      id: step.id,
      roleKey: step.role === null ? null : `role-${step.role}`,
      order: step.order,
      action: step.action,
      identifier: step.identifier,
      value: step.value,
      isSecure: step.is_secure,
      metadata: step.metadata ?? {},
    }));

  return { roles, steps };
}

/**
 * Builds one new step of the given action.
 *
 * A Fetch OTP step is named here rather than by the reader, because its name is
 * never typed.
 *
 * @param config - The action the step is.
 * @param roleKey - The role the step belongs to, or nothing for a scenario's own step.
 * @param siblings - The steps already beside it, which decide its order and name.
 * @returns The new step.
 */
export function buildStep(
  config: StepActionConfig,
  roleKey: string | null,
  siblings: DraftStep[]
): DraftStep {
  const isOtp = config.action === SCENARIO_STEP_ACTIONS.FETCH_OTP;

  const takenNames = siblings
    .filter((step) => step.action === SCENARIO_STEP_ACTIONS.FETCH_OTP)
    .map((step) => step.identifier);

  return {
    key: nextDraftKey(),
    id: null,
    roleKey,
    order: siblings.length + 1,
    action: config.action,
    identifier: isOtp ? otpIdentifierFor(takenNames) : '',
    value: config.defaultValue ?? '',
    isSecure: false,
    metadata: { ...config.defaultMetadata },
  };
}

/**
 * Builds the change that moves one step to another action.
 *
 * The value, the mask and the metadata all belong to the action that was
 * chosen, so they are replaced rather than carried over. The identifier is
 * kept only where the reader typed it themselves: an identifier Fetch OTP
 * named for them is dropped with the action that named it.
 *
 * @param step - The step being changed.
 * @param config - The settings of the action it is changing to.
 * @param siblings - Every step the draft holds, which name the OTP steps already taken.
 * @returns The change to save against the step.
 */
export function buildActionChange(
  step: DraftStep,
  config: StepActionConfig,
  siblings: DraftStep[]
): Partial<DraftStep> {
  const isOtp = config.action === SCENARIO_STEP_ACTIONS.FETCH_OTP;
  const wasOtp = step.action === SCENARIO_STEP_ACTIONS.FETCH_OTP;

  const takenNames = siblings
    .filter((other) => other !== step && other.action === SCENARIO_STEP_ACTIONS.FETCH_OTP)
    .map((other) => other.identifier);

  const keptIdentifier = wasOtp && !isAutoOtpIdentifier(step.identifier) ? step.identifier : '';

  return {
    action: config.action,
    identifier: isOtp ? otpIdentifierFor(takenNames) : keptIdentifier,
    value: config.defaultValue ?? '',
    isSecure: false,
    metadata: { ...config.defaultMetadata },
  };
}

/**
 * The steps of one role, in the order they are replayed.
 *
 * @param steps - Every step the draft holds.
 * @param roleKey - The role to read, or nothing for a scenario's own steps.
 * @returns That role's steps.
 */
export function stepsForRole(steps: DraftStep[], roleKey: string | null) {
  return steps.filter((step) => step.roleKey === roleKey);
}

/**
 * Numbers a list of steps from one, which is the order they are replayed in.
 *
 * @param steps - The steps, already in the order they should run.
 * @returns The same steps, renumbered.
 */
export function renumberSteps(steps: DraftStep[]) {
  return steps.map((step, index) => ({ ...step, order: index + 1 }));
}

/**
 * Builds the payload one step is sent as.
 *
 * @param step - The step to send.
 * @param withRole - Whether the body names the role, which the scenario's own endpoint asks for.
 * @returns The payload.
 */
export function buildStepPayload(step: DraftStep, withRole: boolean): ApiScenarioStepRequest {
  return {
    ...(step.id === null ? {} : { id: step.id }),
    ...(withRole ? { role: null } : {}),
    order: step.order,
    action: step.action,
    identifier: step.identifier,
    value: step.value,
    is_secure: step.isSecure,
    metadata: step.metadata ?? {},
  };
}

/**
 * Whether two drafts hold the same roles and steps.
 *
 * Compared rather than tracked, because every edit replaces the record it
 * touches and a reader can undo an edit by typing the old value back.
 *
 * @param left - One draft.
 * @param right - The other.
 * @returns Whether they are the same.
 */
export function areDraftsEqual(left: ScenarioDraft, right: ScenarioDraft) {
  return JSON.stringify(left) === JSON.stringify(right);
}

/**
 * The settings of the action one step carries.
 *
 * @param step - The step to read.
 * @returns The settings of its action.
 */
export function configForStep(step: DraftStep) {
  return configForAction(step.action);
}
