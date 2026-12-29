import { SCENARIO_STEP_ACTIONS } from '@irene/api/services/dast-automation/types';
import type { DraftRole, DraftStep } from './scenario-draft';

/** The role the worked example is written for. */
export const SAMPLE_ROLE_NAME = 'Default User Role 1';

/** Which example row is shown with its controls out, counted from zero. */
export const SAMPLE_ACTIVE_INDEX = 2;

/** The role the example is drawn under, which is never saved. */
export const SAMPLE_ROLE: DraftRole = { key: 'sample-role', id: null, name: SAMPLE_ROLE_NAME };

const SAMPLE_SEEDS = [
  { action: SCENARIO_STEP_ACTIONS.TAP, identifier: 'button_login_start', value: '2' },
  { action: SCENARIO_STEP_ACTIONS.SELECT, identifier: 'dropdown_region', value: 'North America' },
  {
    action: SCENARIO_STEP_ACTIONS.ENTER_TEXT,
    identifier: 'email_id',
    value: 'user@example.com',
    isSecure: true,
  },
  {
    action: SCENARIO_STEP_ACTIONS.ENTER_TEXT,
    identifier: 'password',
    value: 'P@ssword123',
    isSecure: true,
  },
  { action: SCENARIO_STEP_ACTIONS.CHECK, identifier: 'checkbox_terms', value: 'true' },
  { action: SCENARIO_STEP_ACTIONS.TAP, identifier: 'button_submit', value: '1' },
  { action: SCENARIO_STEP_ACTIONS.WAIT, identifier: 'loading_spinner', value: '5' },
];

/** A login a reader can copy: open the screen, fill it in, submit, wait. */
export const SAMPLE_STEPS: DraftStep[] = SAMPLE_SEEDS.map((seed, index) => ({
  key: `sample-step-${index}`,
  id: null,
  roleKey: SAMPLE_ROLE.key,
  order: index + 1,
  action: seed.action,
  identifier: seed.identifier,
  value: seed.value,
  isSecure: seed.isSecure ?? false,
  metadata: {},
}));
