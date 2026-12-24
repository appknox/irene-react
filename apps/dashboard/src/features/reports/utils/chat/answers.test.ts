import { describe, expect, it } from 'vitest';

import { MOCK_QUESTION_CALLS } from '@tests/luna';

import { answerText, buildAnswers, choiceKey, describeAnswers } from './answers';

const [call] = MOCK_QUESTION_CALLS;

const SKIPPED = 'No preference, use your judgement';

const choices = {
  [choiceKey(call.id, 'Apps')]: { selected: ['All apps'], other: false, custom: '' },
  [choiceKey(call.id, 'Severity')]: { selected: ['High'], other: true, custom: ' and Info ' },
};

describe('answers', () => {
  it('answers a call of several questions by header, with the options and the free text of each', () => {
    expect(buildAnswers(MOCK_QUESTION_CALLS, choices, SKIPPED)).toEqual({
      [call.id]: {
        Apps: { selected: ['All apps'] },
        Severity: { selected: ['High'], custom_answer: 'and Info' },
      },
    });
  });

  it('answers a call of one question with the answer itself', () => {
    const single = [{ id: 'call-2', questions: [call.questions[1]] }];

    expect(
      buildAnswers(
        single,
        { [choiceKey('call-2', 'Severity')]: { selected: ['Low'], other: false, custom: '' } },
        SKIPPED
      )
    ).toEqual({
      'call-2': { selected: ['Low'] },
    });
  });

  it('puts the answers in words for the reader’s message', () => {
    expect(describeAnswers(MOCK_QUESTION_CALLS, choices, 'Skipped')).toBe(
      'Apps: All apps. Severity: High, and Info'
    );
  });

  it('answers a skipped question with words, and declines a call with every question skipped', () => {
    const only = { [choiceKey(call.id, 'Apps')]: choices[choiceKey(call.id, 'Apps')] };

    expect(buildAnswers(MOCK_QUESTION_CALLS, only, SKIPPED)).toEqual({
      [call.id]: { Apps: { selected: ['All apps'] }, Severity: { custom_answer: SKIPPED } },
    });

    expect(buildAnswers(MOCK_QUESTION_CALLS, {}, SKIPPED)).toEqual({
      [call.id]: { cancelled: true },
    });
  });

  it('says skipped for a question the reader skipped', () => {
    expect(describeAnswers(MOCK_QUESTION_CALLS, {}, 'Skipped')).toBe(
      'Apps: Skipped. Severity: Skipped'
    );
  });

  describe('answerText', () => {
    const skipped = { answer: SKIPPED, label: 'Skipped' };
    const [apps, severity] = call.questions;

    it('has nothing to say for a call the answers do not hold', () => {
      expect(answerText(call, apps.header, {}, skipped)).toBeNull();
    });

    it('has nothing to say for a question the call’s answers leave out', () => {
      const answers = { [call.id]: { [apps.header]: { selected: ['All apps'] } } };

      expect(answerText(call, severity.header, answers, skipped)).toBeNull();
    });

    it('reads the options picked, with no free text', () => {
      const answers = { [call.id]: { [apps.header]: { selected: ['iOS only'] } } };

      expect(answerText(call, apps.header, answers, skipped)).toBe('iOS only');
    });

    it('reads the answer of a call of one question from the call itself', () => {
      const single = { id: 'call-2', questions: [severity] };
      const answers = { 'call-2': { selected: ['High'], custom_answer: 'and Info' } };

      expect(answerText(single, severity.header, answers, skipped)).toBe('High, and Info');
    });

    it('reads a skipped question, and one answered with nothing, as skipped', () => {
      const answers = {
        [call.id]: { [apps.header]: { custom_answer: SKIPPED }, [severity.header]: {} },
      };

      expect(answerText(call, apps.header, answers, skipped)).toBe('Skipped');
      expect(answerText(call, severity.header, answers, skipped)).toBe('Skipped');
    });

    it('reads a declined call as skipped', () => {
      expect(answerText(call, apps.header, { [call.id]: { cancelled: true } }, skipped)).toBe(
        'Skipped'
      );
    });
  });
});
