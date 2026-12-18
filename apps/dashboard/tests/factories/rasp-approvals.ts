import { faker } from '@faker-js/faker';
import type { ApiRaspApprovalRow } from '@irene/api/services/rasp';

/** A principal's identifier as rasp-api records a requester or decider. */
const buildIdent = () => `gateway:${faker.string.uuid()}`;

/** A publish request waiting for a second operator, setting one rule of an app. */
export const buildRaspApproval = (
  overrides: Partial<ApiRaspApprovalRow> = {}
): ApiRaspApprovalRow => ({
  id: faker.string.uuid(),
  action: 'policy.publish',
  payload: {
    appId: `com.${faker.word.noun()}.${faker.string.alpha({ length: 8, casing: 'lower' })}`,
    document: {
      rules: {
        [`device.${faker.string.alpha({ length: 8, casing: 'lower' })}`]: { action: 'WARN' },
      },
    },
  },
  requestedBy: buildIdent(),
  decidedBy: '',
  state: 'pending',
  requestedAt: faker.date.recent().toISOString(),
  decidedAt: null,
  ...overrides,
});

/** A request another operator already decided. */
export const buildRaspDecidedApproval = (
  overrides: Partial<ApiRaspApprovalRow> = {}
): ApiRaspApprovalRow =>
  buildRaspApproval({
    decidedBy: buildIdent(),
    state: faker.helpers.arrayElement(['approved', 'refused']),
    decidedAt: faker.date.recent().toISOString(),
    ...overrides,
  });
