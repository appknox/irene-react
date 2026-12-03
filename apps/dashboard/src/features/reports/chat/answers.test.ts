import { describe, expect, it } from 'vitest';

import { MOCK_QUESTION_CALLS } from '@/features/reports/chat/data-source/mock-fixtures';

import { buildAnswers, choiceKey, describeAnswers } from './answers';

const [call] = MOCK_QUESTION_CALLS;

const choices = {
  [choiceKey(call.id, 'Apps')]: { selected: ['All apps'], other: false, custom: '' },
  [choiceKey(call.id, 'Severity')]: { selected: ['High'], other: true, custom: ' and Info ' },
};

describe('answers', () => {
  it('answers a call of several questions by header, with the options and the free text of each', () => {
    expect(buildAnswers(MOCK_QUESTION_CALLS, choices)).toEqual({
      [call.id]: {
        Apps: { selected: ['All apps'] },
        Severity: { selected: ['High'], custom_answer: 'and Info' },
      },
    });
  });

  it('answers a call of one question with the answer itself', () => {
    const single = [{ id: 'call-2', questions: [call.questions[1]] }];

    expect(
      buildAnswers(single, {
        [choiceKey('call-2', 'Severity')]: { selected: ['Low'], other: false, custom: '' },
      })
    ).toEqual({
      'call-2': { selected: ['Low'] },
    });
  });

  it('puts the answers in words for the reader’s message', () => {
    expect(describeAnswers(MOCK_QUESTION_CALLS, choices)).toBe(
      'Apps: All apps. Severity: High, and Info'
    );
  });
});
