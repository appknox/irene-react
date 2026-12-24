import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { akMT } from '@irene/translations/intl';
import { TranslationsProvider } from '@irene/translations/provider';

import { MOCK_QUESTION_CALLS } from '@tests/luna';

import { QuestionForm } from './question-form';

const SKIPPED_ANSWER = akMT('reportModule.chat.questions.skippedAnswer');

const renderForm = (props: Partial<Parameters<typeof QuestionForm>[0]> = {}) => {
  const onSubmit = vi.fn();

  render(
    <TranslationsProvider>
      <QuestionForm
        calls={MOCK_QUESTION_CALLS}
        answered={false}
        disabled={false}
        onSubmit={onSubmit}
        {...props}
      />
    </TranslationsProvider>
  );

  return onSubmit;
};

const button = (key: 'next' | 'submit' | 'skip') => {
  const label = akMT(`reportModule.chat.questions.${key}`);

  return screen.getByRole('button', { name: new RegExp(`^${label}`) });
};

const other = () => screen.getByRole('radio', { name: akMT('reportModule.chat.questions.other') });

describe('QuestionForm', () => {
  it('asks one question at a time and pages through them', async () => {
    renderForm();

    expect(screen.getByText('Which apps should the report cover?')).toBeInTheDocument();
    expect(screen.queryByText('Which severities do you want to see?')).not.toBeInTheDocument();
    expect(screen.getByText('1 of 2')).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole('button', { name: akMT('reportModule.chat.questions.nextQuestion') })
    );

    expect(screen.getByText('Which severities do you want to see?')).toBeInTheDocument();
    expect(screen.getByText('2 of 2')).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole('button', { name: akMT('reportModule.chat.questions.previousQuestion') })
    );

    expect(screen.getByText('Which apps should the report cover?')).toBeInTheDocument();
  });

  it('has no pager for a single question', () => {
    renderForm({ calls: [{ id: 'call-2', questions: [MOCK_QUESTION_CALLS[0].questions[0]] }] });

    expect(
      screen.queryByRole('button', { name: akMT('reportModule.chat.questions.nextQuestion') })
    ).not.toBeInTheDocument();

    expect(button('submit')).toBeInTheDocument();
  });

  it('waits for an answer before it goes on, and reads Submit on the last question', async () => {
    renderForm();

    expect(button('next')).toBeDisabled();

    await userEvent.click(screen.getByRole('radio', { name: /All apps/ }));
    expect(button('next')).toBeEnabled();

    await userEvent.click(button('next'));

    expect(button('submit')).toBeDisabled();
    await userEvent.click(screen.getByRole('checkbox', { name: 'High' }));
    expect(button('submit')).toBeEnabled();
  });

  it('takes one option for a single-choice question and several for a multiple-choice one', async () => {
    renderForm();

    expect(screen.getByRole('radiogroup')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('radio', { name: /All apps/ }));
    await userEvent.click(screen.getByRole('radio', { name: /Android only/ }));

    expect(screen.getByRole('radio', { name: /All apps/ })).toHaveAttribute(
      'aria-checked',
      'false'
    );

    expect(screen.getByRole('radio', { name: /Android only/ })).toHaveAttribute(
      'aria-checked',
      'true'
    );

    await userEvent.click(button('next'));
    await userEvent.click(screen.getByRole('checkbox', { name: 'High' }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'Low' }));

    expect(screen.getByRole('group')).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'High' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('checkbox', { name: 'Low' })).toHaveAttribute('aria-checked', 'true');
  });

  it('opens a focused input for Other, which takes the place of the option in a single-choice question', async () => {
    renderForm();

    await userEvent.click(screen.getByRole('radio', { name: /iOS only/ }));
    await userEvent.click(other());

    expect(screen.getByRole('textbox')).toHaveFocus();

    expect(screen.getByRole('radio', { name: /iOS only/ })).toHaveAttribute(
      'aria-checked',
      'false'
    );

    expect(button('next')).toBeDisabled();

    await userEvent.type(screen.getByRole('textbox'), 'Web');
    expect(button('next')).toBeEnabled();

    await userEvent.click(screen.getByRole('radio', { name: /iOS only/ }));
    expect(other()).toHaveAttribute('aria-checked', 'false');
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('sends the chosen options and the reader’s own words', async () => {
    const onSubmit = renderForm();

    await userEvent.click(screen.getByRole('radio', { name: /iOS only/ }));
    await userEvent.click(button('next'));
    await userEvent.click(screen.getByRole('checkbox', { name: 'High' }));

    await userEvent.click(
      screen.getByRole('checkbox', { name: akMT('reportModule.chat.questions.other') })
    );

    await userEvent.type(screen.getByRole('textbox'), 'Info');
    await userEvent.click(button('submit'));

    expect(onSubmit).toHaveBeenCalledWith(
      {
        'call-1': {
          Apps: { selected: ['iOS only'] },
          Severity: { selected: ['High'], custom_answer: 'Info' },
        },
      },
      'Apps: iOS only. Severity: High, Info'
    );
  });

  it('moves on from a skipped question and sends it as no preference', async () => {
    const onSubmit = renderForm();

    await userEvent.click(button('skip'));
    expect(screen.getByText('2 of 2')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('checkbox', { name: 'Low' }));
    await userEvent.click(button('submit'));

    expect(onSubmit).toHaveBeenCalledWith(
      {
        'call-1': {
          Apps: { custom_answer: SKIPPED_ANSWER },
          Severity: { selected: ['Low'] },
        },
      },
      `Apps: ${akMT('reportModule.chat.questions.skipped')}. Severity: Low`
    );
  });

  it('declines a call when every question of it is skipped', async () => {
    const onSubmit = renderForm();

    await userEvent.click(button('skip'));
    await userEvent.click(button('skip'));

    expect(onSubmit).toHaveBeenCalledWith(
      { 'call-1': { cancelled: true } },
      `Apps: ${akMT('reportModule.chat.questions.skipped')}. Severity: ${akMT('reportModule.chat.questions.skipped')}`
    );
  });

  it('goes on with Cmd+Enter once the question is answered, and sends from the last', async () => {
    const onSubmit = renderForm();

    await userEvent.keyboard('{Meta>}{Enter}{/Meta}');
    expect(screen.getByText('1 of 2')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('radio', { name: /All apps/ }));
    await userEvent.keyboard('{Meta>}{Enter}{/Meta}');
    expect(screen.getByText('2 of 2')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('checkbox', { name: 'High' }));
    await userEvent.keyboard('{Control>}{Enter}{/Control}');

    expect(onSubmit).toHaveBeenCalledOnce();
  });

  it('moves between options with the arrows and chooses with Space or a number', async () => {
    renderForm();

    screen.getByRole('radio', { name: /All apps/ }).focus();
    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByRole('radio', { name: /Android only/ })).toHaveFocus();

    await userEvent.keyboard(' ');

    expect(screen.getByRole('radio', { name: /Android only/ })).toHaveAttribute(
      'aria-checked',
      'true'
    );

    await userEvent.keyboard('3');
    expect(screen.getByRole('radio', { name: /iOS only/ })).toHaveAttribute('aria-checked', 'true');
  });

  it('shows answered questions with their answers under them, not a card', async () => {
    renderForm({
      answered: true,
      answers: {
        'call-1': {
          Apps: { custom_answer: akMT('reportModule.chat.questions.skippedAnswer') },
          Severity: { selected: ['High'], custom_answer: 'Info' },
        },
      },
    });

    const toggle = screen.getByRole('button', {
      name: akMT('reportModule.chat.questions.asked', { count: 2 }),
    });

    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('Which apps should the report cover?')).toBeInTheDocument();
    expect(screen.getByText(akMT('reportModule.chat.questions.skipped'))).toBeInTheDocument();
    expect(screen.getByText('High, Info')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Skip/ })).not.toBeInTheDocument();

    await userEvent.click(toggle);
    expect(screen.queryByText('High, Info')).not.toBeInTheDocument();
  });

  it('says the questions were replied to in chat when a message answered them', () => {
    renderForm({ answered: true, answers: null });

    expect(screen.getAllByText(akMT('reportModule.chat.questions.repliedInChat'))).toHaveLength(3);
  });

  it('shows a declined call as skipped', () => {
    renderForm({ answered: true, answers: { 'call-1': { cancelled: true } } });

    expect(screen.getAllByText(akMT('reportModule.chat.questions.skipped'))).toHaveLength(2);
  });

  it('does not send while a turn is running', async () => {
    const onSubmit = renderForm({ disabled: true });

    await userEvent.click(screen.getByRole('radio', { name: /All apps/ }));

    expect(button('next')).toBeDisabled();
    expect(button('skip')).toBeDisabled();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('takes back an option chosen a second time, in either kind of question', async () => {
    renderForm();

    const apps = screen.getByRole('radio', { name: /All apps/ });

    await userEvent.click(apps);
    await userEvent.click(apps);

    expect(apps).toHaveAttribute('aria-checked', 'false');
    expect(button('next')).toBeDisabled();

    await userEvent.click(apps);
    await userEvent.click(button('next'));

    const high = screen.getByRole('checkbox', { name: 'High' });

    await userEvent.click(high);
    await userEvent.click(high);

    expect(high).toHaveAttribute('aria-checked', 'false');
    expect(button('submit')).toBeDisabled();
  });

  it('chooses Other with the number after the options, and nothing with a number past it', async () => {
    renderForm();

    screen.getByRole('radio', { name: /All apps/ }).focus();
    await userEvent.keyboard('9');

    expect(screen.queryByRole('radio', { checked: true })).not.toBeInTheDocument();

    await userEvent.keyboard('4');

    expect(other()).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('textbox')).toHaveFocus();
  });

  it('moves up the options with the up arrow, and stops at the first', async () => {
    renderForm();

    screen.getByRole('radio', { name: /Android only/ }).focus();
    await userEvent.keyboard('{ArrowUp}');
    expect(screen.getByRole('radio', { name: /All apps/ })).toHaveFocus();

    await userEvent.keyboard('{ArrowUp}');
    expect(screen.getByRole('radio', { name: /All apps/ })).toHaveFocus();
  });

  it('stays on an unanswered question when Cmd+Enter is pressed in it', async () => {
    const onSubmit = renderForm();

    screen.getByRole('radio', { name: /All apps/ }).focus();
    await userEvent.keyboard('{Meta>}{Enter}{/Meta}');

    expect(screen.getByText('1 of 2')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
