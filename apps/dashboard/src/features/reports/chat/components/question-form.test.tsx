import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { akMT } from '@irene/translations/intl';
import { TranslationsProvider } from '@irene/translations/provider';

import { MOCK_QUESTION_CALLS } from '@/features/reports/chat/data-source/mock-fixtures';

import { QuestionForm } from './question-form';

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

const cont = () =>
  screen.getByRole('button', { name: akMT('reportModule.chat.questions.continue') });

describe('QuestionForm', () => {
  it('waits for an answer to every question before it continues', async () => {
    renderForm();

    expect(cont()).toBeDisabled();

    await userEvent.click(screen.getByRole('radio', { name: /All apps/ }));
    expect(cont()).toBeDisabled();

    await userEvent.click(screen.getByRole('checkbox', { name: 'High' }));
    expect(cont()).toBeEnabled();
  });

  it('takes one option for a single-choice question and several for a multiple-choice one', async () => {
    renderForm();

    await userEvent.click(screen.getByRole('radio', { name: /All apps/ }));
    await userEvent.click(screen.getByRole('radio', { name: /Android only/ }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'High' }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'Low' }));

    expect(screen.getByRole('radio', { name: /All apps/ })).toHaveAttribute(
      'aria-checked',
      'false'
    );

    expect(screen.getByRole('radio', { name: /Android only/ })).toHaveAttribute(
      'aria-checked',
      'true'
    );

    expect(screen.getByRole('checkbox', { name: 'High' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('checkbox', { name: 'Low' })).toHaveAttribute('aria-checked', 'true');
  });

  it('sends the chosen options and the reader’s own words', async () => {
    const onSubmit = renderForm();

    await userEvent.click(screen.getByRole('radio', { name: /iOS only/ }));

    await userEvent.click(
      screen.getAllByRole('checkbox', { name: akMT('reportModule.chat.questions.other') })[0]
    );

    await userEvent.type(screen.getByRole('textbox'), 'Info');
    await userEvent.click(cont());

    expect(onSubmit).toHaveBeenCalledWith(
      { 'call-1': { Apps: { selected: ['iOS only'] }, Severity: { custom_answer: 'Info' } } },
      'Apps: iOS only. Severity: Info'
    );
  });

  it('shows an answered set of questions as a line, not a form', () => {
    renderForm({ answered: true });

    expect(
      screen.getByText(akMT('reportModule.chat.questions.answered', { headers: 'Apps, Severity' }))
    ).toBeInTheDocument();

    expect(
      screen.queryByRole('button', { name: akMT('reportModule.chat.questions.continue') })
    ).not.toBeInTheDocument();
  });

  it('does not send while a turn is running', async () => {
    renderForm({ disabled: true });

    await userEvent.click(screen.getByRole('radio', { name: /All apps/ }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'High' }));

    expect(cont()).toBeDisabled();
  });
});
