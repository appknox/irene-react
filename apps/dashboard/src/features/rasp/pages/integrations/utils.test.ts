import { describe, expect, it } from 'vitest';

import {
  buildRaspIntegrationSummary,
  buildRaspSplunk,
  buildRaspWebhook,
} from '@tests/factories/rasp-integrations';

import {
  answerText,
  deliveryStatus,
  groupIntegrations,
  integrationName,
  isHttpsAddress,
  splitAddress,
  summaryBars,
  webhooksStatus,
} from './utils';

describe('webhooksStatus', () => {
  it.each([
    [[], undefined],
    [['active', 'paused'], 'active'],
    [['paused', 'paused'], 'paused'],
    [['paused', 'failing', 'active'], 'failing'],
  ] as const)('reads %j as %s', (statuses, expected) => {
    expect(webhooksStatus(statuses.map((status) => ({ status })))).toBe(expected);
  });
});

it('keeps the first Splunk, and lists a second one with the old kinds', () => {
  const [splunk, second] = [buildRaspSplunk(), buildRaspSplunk()];
  const webhook = buildRaspWebhook();
  const slack = buildRaspWebhook({ kind: 'slack' });

  expect(groupIntegrations([slack, splunk, webhook, second])).toEqual({
    splunk,
    webhooks: [webhook],
    others: [slack, second],
  });
});

it.each([
  [{ kind: 'splunk', name: 'SOC relay' }, 'Splunk'],
  [{ kind: 'webhook', name: 'Fraud engine' }, 'Fraud engine'],
  [{ kind: 'slack', name: '' }, 'Slack'],
  [{ kind: 'pager', name: '' }, 'pager'],
])('calls %j %s', (integration, name) => {
  expect(integrationName(integration)).toBe(name);
});

it.each([
  ['https://events.example.com', true],
  ['https://events.example.com:8088/hook', true],
  ['http://events.example.com', false],
  ['events.example.com', false],
  ['https://', false],
  ['', false],
])('takes %s as an address: %s', (address, expected) => {
  expect(isHttpsAddress(address)).toBe(expected);
});

it.each([
  ['https://a.example.com/hook/1', { host: 'https://a.example.com', path: '/hook/1' }],
  ['https://a.example.com:8088', { host: 'https://a.example.com:8088', path: '' }],
  ['a.example.com/hook', { host: 'a.example.com/hook', path: '' }],
])('splits %s after its host', (address, parts) => {
  expect(splitAddress(address)).toEqual(parts);
});

it.each([
  ['pending', 'waiting'],
  ['delivered', 'delivered'],
  ['dead', 'failed'],
  ['dropped', 'failed'],
] as const)('counts %s as %s', (state, status) => {
  expect(deliveryStatus(state)).toBe(status);
});

it.each([
  [{ statusCode: 503, errorClass: 'sink-refused' }, 'Answered 503'],
  [{ statusCode: null, errorClass: 'sink-timeout' }, 'Did not answer in time'],
  [{ statusCode: null, errorClass: 'something-new' }, 'Failed for an unknown reason'],
  [{ statusCode: null, errorClass: '' }, ''],
])('puts %j in words', (answer, text) => {
  expect(answerText(answer)).toBe(text);
});

it('makes a bar of each step, which add up to the totals', () => {
  const { slots, ...totals } = buildRaspIntegrationSummary([
    { delivered: 5, failed: 1 },
    {},
    { delivered: 2, waiting: 4 },
  ]);

  const bars = summaryBars(slots);

  expect(bars).toHaveLength(12);

  for (const status of ['delivered', 'waiting', 'failed'] as const) {
    expect(bars.reduce((sum, { counts }) => sum + counts[status], 0)).toBe(totals[status]);
  }
});
