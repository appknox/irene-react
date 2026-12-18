import { describe, expect, it } from 'vitest';

import { buildRaspAssistantAnswer } from '@tests/factories';

import { isAssistantAnswer, RaspAssistantContractError } from './assistant';
import type { ApiRaspAssistantAnswer } from './types';

/** A well-formed answer with one part replaced, to break exactly that part. */
const breaking = (
  intent: ApiRaspAssistantAnswer['intent'],
  change: (answer: ApiRaspAssistantAnswer) => unknown
) => change(buildRaspAssistantAnswer(intent));

describe('isAssistantAnswer', () => {
  it.each(['detection_trend', 'threat_family_mix', 'eval_evidence_mix'] as const)(
    'accepts a self-consistent %s answer',
    (intent) => {
      expect(isAssistantAnswer(buildRaspAssistantAnswer(intent))).toBe(true);
    }
  );

  it('accepts an answer with no chart when it has no table rows either', () => {
    expect(
      isAssistantAnswer(
        buildRaspAssistantAnswer('threat_family_mix', { chart: null, tableRows: [] })
      )
    ).toBe(true);
  });

  it.each([null, 'answer', 42])('refuses %s, which is not an object', (value) => {
    expect(isAssistantAnswer(value)).toBe(false);
  });

  it.each<[string, () => unknown]>([
    ['an unknown state', () => breaking('threat_family_mix', (a) => ({ ...a, state: 'done' }))],
    ['an unknown intent', () => breaking('threat_family_mix', (a) => ({ ...a, intent: 'sql' }))],
    [
      'a headline over 300 characters',
      () => breaking('threat_family_mix', (a) => ({ ...a, headline: 'x'.repeat(301) })),
    ],
    [
      'a fractional metric version',
      () => breaking('threat_family_mix', (a) => ({ ...a, metricVersion: 1.5 })),
    ],
    [
      'two sources',
      () => breaking('threat_family_mix', (a) => ({ ...a, sources: [...a.sources, ...a.sources] })),
    ],
    [
      'a source table of the other half',
      () =>
        breaking('eval_evidence_mix', (a) => ({
          ...a,
          sources: [{ ...a.sources[0], table: 'assistant_prod_hourly' }],
        })),
    ],
    [
      'a ready answer with no completeness mark',
      () =>
        breaking('threat_family_mix', (a) => ({
          ...a,
          sources: [{ ...a.sources[0], completeThrough: null }],
        })),
    ],
    ['no table rows list', () => breaking('threat_family_mix', (a) => ({ ...a, tableRows: null }))],
    ['no facts list', () => breaking('threat_family_mix', (a) => ({ ...a, facts: null }))],
    [
      'a fact with a text value',
      () =>
        breaking('threat_family_mix', (a) => ({
          ...a,
          facts: [{ ...a.facts[0], value: '12' }],
        })),
    ],
    [
      'table rows with no chart',
      () => breaking('threat_family_mix', (a) => ({ ...a, chart: null })),
    ],
    [
      'an unknown chart kind',
      () =>
        breaking('threat_family_mix', (a) => ({
          ...a,
          chart: a.chart && { ...a.chart, kind: 'pie' },
        })),
    ],
    [
      'more than 48 categories',
      () =>
        breaking('threat_family_mix', (a) => ({
          ...a,
          chart: a.chart && { ...a.chart, categories: Array.from({ length: 49 }, String) },
        })),
    ],
    [
      'a trend with one series',
      () =>
        breaking('detection_trend', (a) => ({
          ...a,
          chart: a.chart && { ...a.chart, series: a.chart.series.slice(0, 1) },
        })),
    ],
    [
      'a series shorter than the categories',
      () =>
        breaking('threat_family_mix', (a) => ({
          ...a,
          chart: a.chart && {
            ...a.chart,
            series: [{ ...a.chart.series[0], values: a.chart.series[0].values.slice(1) }],
          },
        })),
    ],
    [
      'fewer table rows than categories',
      () => breaking('threat_family_mix', (a) => ({ ...a, tableRows: a.tableRows.slice(1) })),
    ],
    [
      'a table row that disagrees with the chart',
      () =>
        breaking('threat_family_mix', (a) => ({
          ...a,
          tableRows: a.tableRows.map((row, index) =>
            index === 0 ? { ...row, value: (row.value ?? 0) + 1 } : row
          ),
        })),
    ],
    [
      'a trend row whose prior disagrees with the prior series',
      () =>
        breaking('detection_trend', (a) => ({
          ...a,
          tableRows: a.tableRows.map((row) => ({ ...row, prior: -1 })),
        })),
    ],
    [
      'a total that does not sum the table',
      () =>
        breaking('threat_family_mix', (a) => ({
          ...a,
          facts: [{ ...a.facts[0], value: (a.facts[0].value ?? 0) + 1 }],
        })),
    ],
  ])('refuses %s', (_, build) => {
    expect(isAssistantAnswer(build())).toBe(false);
  });
});

describe('RaspAssistantContractError', () => {
  it('names the contract it enforces, for the screen that reports it', () => {
    const error = new RaspAssistantContractError();

    expect(error.reason).toBe('assistant_contract_invalid');
    expect(error).toBeInstanceOf(Error);
  });
});
