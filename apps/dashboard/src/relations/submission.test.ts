import { describe, expect, it } from 'vitest';

import {
  submissionFailed,
  submissionIsAnalyzing,
  submissionProgress,
  submissionStates,
} from '@/relations/submission';

import { ENUMS } from '@irene/enums';
import { buildSubmission } from '@tests/factories';

describe('submission helpers', () => {
  it('gives a percentage only for the stages irene lists', () => {
    expect(
      submissionProgress(buildSubmission({ status: ENUMS.SUBMISSION_STATUS.STORE_DOWNLOADING }))
    ).toBe(40);

    expect(
      submissionProgress(buildSubmission({ status: ENUMS.SUBMISSION_STATUS.ANALYZING }))
    ).toBeUndefined();

    expect(submissionProgress(null)).toBeUndefined();
  });

  it('tells a failed upload from one being analysed', () => {
    const failed = buildSubmission({ status: ENUMS.SUBMISSION_STATUS.STORE_UPLOAD_FAILED });
    const analysing = buildSubmission({ status: ENUMS.SUBMISSION_STATUS.ANALYZING });

    expect(submissionFailed(failed)).toBe(true);
    expect(submissionIsAnalyzing(failed)).toBe(false);
    expect(submissionIsAnalyzing(analysing)).toBe(true);
    expect(submissionFailed(undefined)).toBe(false);
  });
});

describe('submissionStates', () => {
  it('answers every question of the upload it is given', () => {
    const analyzing = buildSubmission({ status: ENUMS.SUBMISSION_STATUS.ANALYZING });

    expect(submissionStates(analyzing)).toEqual({
      progress: undefined,
      isFailed: false,
      isAnalyzing: true,
    });
  });

  it('answers for an upload that is not running', () => {
    expect(submissionStates(null)).toEqual({
      progress: undefined,
      isFailed: false,
      isAnalyzing: false,
    });
  });
});
