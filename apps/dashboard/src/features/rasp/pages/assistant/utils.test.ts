import { describe, expect, it } from 'vitest';
import { raspAssistantIntentOf, raspAssistantScopeOf } from './utils';

describe('raspAssistantIntentOf', () => {
  it.each([
    ['What evidence do the imported evals contain?', 'eval_evidence_mix'],
    ['Which threat families produced the most reports?', 'threat_family_mix'],
    ['Show detections by hour', 'detection_trend'],
    ['Welche Meldungen kamen in den letzten Stunden?', 'detection_trend'],
  ] as const)('reads %j as %s', (question, intent) => {
    expect(raspAssistantIntentOf(question)).toBe(intent);
  });

  it.each([
    ['', 'empty'],
    ['Show me the card payments made on that device', 'records and payments'],
    ['select * from events', 'a query'],
    ['What is the weather?', 'anything else'],
    [`detections ${'x'.repeat(300)}`, 'too long'],
  ])('refuses %j (%s)', (question) => {
    expect(raspAssistantIntentOf(question)).toBeNull();
  });
});

describe('raspAssistantScopeOf', () => {
  it('reads the evals for the eval question and production events for the rest', () => {
    expect(raspAssistantScopeOf('eval_evidence_mix')).toBe('eval:read');
    expect(raspAssistantScopeOf('detection_trend')).toBe('events:read');
    expect(raspAssistantScopeOf('threat_family_mix')).toBe('events:read');
  });
});
