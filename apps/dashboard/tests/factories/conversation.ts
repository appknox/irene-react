import { faker } from '@faker-js/faker';

import { ENUMS } from '@irene/enums';

import type {
  ApiConversation,
  ApiConversationDetail,
  ApiConversationMessage,
  ApiTurn,
} from '@irene/api/services/conversation';

/** A turn that made a report, unless a test pins another outcome. */
export const buildTurn = (overrides: Partial<ApiTurn> = {}): ApiTurn => ({
  id: faker.number.int({ min: 1, max: 99999 }),
  query: faker.lorem.sentence(),
  kind: 'report',
  reply: faker.lorem.sentence(),
  suggestions: [],
  action: null,
  questions: null,
  thought_seconds: faker.number.int({ min: 1, max: 9 }),
  status: ENUMS.AI_REPORTING_REQUEST_STATUS.COMPLETED,
  error: false,
  error_message: null,
  cancel_requested: false,
  report: {
    id: faker.number.int({ min: 1, max: 99999 }),
    title: faker.lorem.words(4),
    report_type: 'xlsx',
    row_count: faker.number.int({ min: 0, max: 500 }),
    created_on: faker.date.recent().toISOString(),
  },
  created_on: faker.date.recent().toISOString(),
  finished_on: faker.date.recent().toISOString(),
  ...overrides,
});

/** An idle conversation. */
export const buildConversation = (overrides: Partial<ApiConversation> = {}): ApiConversation => ({
  id: faker.string.uuid(),
  title: faker.lorem.words(4),
  status: 'idle',
  current_report: null,
  version: faker.number.int({ min: 1, max: 99 }),
  created_on: faker.date.past().toISOString(),
  updated_on: faker.date.recent().toISOString(),
  ...overrides,
});

/** A message that was delivered, unless a test pins another standing. */
export const buildConversationMessage = (
  overrides: Partial<ApiConversationMessage> = {}
): ApiConversationMessage => ({
  id: faker.number.int({ min: 1, max: 99999 }),
  text: faker.lorem.sentence(),
  mode: 'send',
  status: 'delivered',
  starts_turn: false,
  turn: faker.number.int({ min: 1, max: 99999 }),
  answers: null,
  idempotency_key: null,
  created_on: faker.date.recent().toISOString(),
  ...overrides,
});

/** A conversation with its turns and messages. */
export const buildConversationDetail = (
  turns: ApiTurn[] = [buildTurn()],
  overrides: Partial<ApiConversationDetail> = {}
): ApiConversationDetail => ({
  conversation: buildConversation(),
  turns,
  messages: [],
  ...overrides,
});
