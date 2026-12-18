import { describe, expect, it } from 'vitest';

import {
  raspEvalCaseOptions,
  raspEvalCasesOptions,
  raspEvalEvidenceOptions,
  raspEvalRunOptions,
  raspLicencesOptions,
  raspSdkBundleOptions,
  raspSettingsKeys,
} from './settings';

describe('the Settings queries', () => {
  it.each([
    ['a release bundle', raspSdkBundleOptions],
    ['an eval run', raspEvalRunOptions],
    ['a run’s cases', raspEvalCasesOptions],
    ['an eval case', raspEvalCaseOptions],
    ['a piece of evidence', raspEvalEvidenceOptions],
  ])('waits on the organization and %s', (_, options) => {
    expect(options('', 'id-1').enabled).toBe(false);
    expect(options('1', '').enabled).toBe(false);
    expect(options('1', 'id-1').enabled).toBe(true);
  });

  it('reads the ledger again every 15 seconds', () => {
    expect(raspLicencesOptions('1').refetchInterval).toBe(15_000);
  });

  it('keeps every key beneath the organization’s RASP root', () => {
    expect(raspSettingsKeys.evalCases('1', 'run-1')).toEqual([
      'rasp',
      '1',
      'evals',
      'runs',
      'run-1',
      'cases',
    ]);

    expect(raspSettingsKeys.licenceKeys('1')).toEqual(['rasp', '1', 'licensing', 'key-status']);
  });
});
