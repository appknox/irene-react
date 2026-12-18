import { faker } from '@faker-js/faker';
import type { ApiRaspAssistantAnswer, ApiRaspAssistantIntent } from '@irene/api/services/rasp';

/**
 * An answer to one of the assistant's questions that agrees with itself: its
 * table repeats its chart, and its total fact sums the table, as the console
 * checks before it shows one.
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
    window: {
      from: faker.date.recent().toISOString(),
      to: new Date().toISOString(),
      bucket: 'hour',
    },
    asOf: faker.date.recent().toISOString(),
    metricVersion: faker.number.int({ min: 1, max: 9 }),
    headline: faker.lorem.sentence(),
    facts: [
      {
        id: isEvals ? 'importedCases' : 'acceptedDetections',
        value: total,
        unit: faker.word.noun(),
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
    limitations: [faker.lorem.sentence()],
    ...overrides,
  };
};
