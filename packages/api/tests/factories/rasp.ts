import { faker } from '@faker-js/faker';

import type {
  ApiRaspAppRow,
  ApiRaspAssistantAnswer,
  ApiRaspAssistantIntent,
  ApiRaspBuildRow,
} from '@irene/api/services/rasp';

export const buildRaspAppRow = (overrides: Partial<ApiRaspAppRow> = {}): ApiRaspAppRow => ({
  path: faker.helpers.arrayElement(['wrapped', 'sdk'] as const),
  appId: `com.${faker.word.noun()}.${faker.word.noun()}`,
  platform: 'android',
  createdAt: faker.date.past().toISOString(),
  ...overrides,
});

export const buildRaspBuildRow = (overrides: Partial<ApiRaspBuildRow> = {}): ApiRaspBuildRow => ({
  id: faker.string.uuid(),
  kind: 'wrap',
  status: faker.helpers.arrayElement(['queued', 'running', 'succeeded', 'failed']),
  protectionMode: faker.helpers.arrayElement(['monitor', 'protective'] as const),
  stages: [{ name: 'wrap', state: 'done' }],
  sourceName: `${faker.word.noun()}.apk`,
  sourceSha256: faker.string.hexadecimal({ length: 64, prefix: '' }),
  outputName: `${faker.word.noun()}-protected.apk`,
  outputSha256: faker.string.hexadecimal({ length: 64, prefix: '' }),
  report: null,
  error: '',
  exitCode: 0,
  actor: faker.internet.email(),
  profile: faker.word.noun(),
  profileId: faker.string.uuid(),
  createdAt: faker.date.past().toISOString(),
  startedAt: null,
  finishedAt: null,
  profileRevision: faker.number.int({ min: 0, max: 20 }),
  profileRevisionHash: faker.string.hexadecimal({ length: 64, prefix: '' }),
  ...overrides,
});

/**
 * An assistant answer whose chart, table and total agree, as the contract
 * demands. A test that breaks one of them does so through `overrides`.
 *
 * @param intent - The question it answers, which decides its series and source.
 * @param overrides - Fields to pin.
 * @returns A self-consistent answer.
 */
export const buildRaspAssistantAnswer = (
  intent: ApiRaspAssistantIntent = 'threat_family_mix',
  overrides: Partial<ApiRaspAssistantAnswer> = {}
): ApiRaspAssistantAnswer => {
  const isTrend = intent === 'detection_trend';
  const isEvals = intent === 'eval_evidence_mix';

  const categories = faker.helpers.uniqueArray(() => faker.word.noun(), 3);
  const values = categories.map(() => faker.number.int({ min: 0, max: 500 }));
  const priors = categories.map(() => faker.number.int({ min: 0, max: 500 }));
  const total = values.reduce((sum, value) => sum + value, 0);

  const measured = (value: number) => ({ value, state: 'measured' as const });

  return {
    state: 'ready',
    completeness: 'complete',
    intent,
    window: null,
    asOf: faker.date.recent().toISOString(),
    metricVersion: 1,
    headline: faker.lorem.sentence(),
    facts: [
      {
        id: isEvals ? 'importedCases' : 'acceptedDetections',
        value: total,
        unit: 'count',
        state: 'measured',
      },
    ],
    chart: {
      kind: isTrend ? 'line' : 'bar',
      title: faker.lorem.words(3),
      categories,
      series: [
        { id: 'current', values: values.map(measured) },
        ...(isTrend ? [{ id: 'prior', values: priors.map(measured) }] : []),
      ],
    },
    tableRows: categories.map((label, index) => ({
      label,
      value: values[index],
      ...(isTrend ? { prior: priors[index] } : {}),
    })),
    sources: [
      {
        id: faker.string.uuid(),
        table: isEvals ? 'assistant_eval_daily' : 'assistant_prod_hourly',
        status: 'complete',
        completeThrough: faker.date.recent().toISOString(),
      },
    ],
    limitations: [],
    ...overrides,
  };
};
