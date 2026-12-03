import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { akMT } from '@irene/translations/intl';
import { TranslationsProvider } from '@irene/translations/provider';

import { UserMessage } from './user-message';

const renderMessage = (status?: 'pending' | 'queued' | 'delivered') => {
  const onRerun = vi.fn();

  render(
    <TranslationsProvider>
      <UserMessage
        text="Only Android"
        posted={status && { id: 1, mode: 'queue', status }}
        onRerun={onRerun}
      />
    </TranslationsProvider>
  );

  return onRerun;
};

describe('UserMessage', () => {
  it('runs the same words again from Rerun', async () => {
    const onRerun = renderMessage();

    await userEvent.click(
      screen.getByRole('button', { name: akMT('reportModule.chat.actions.rerun') })
    );

    expect(onRerun).toHaveBeenCalledWith('Only Android');
  });

  it('copies the words from Copy, and says so', async () => {
    const user = userEvent.setup();

    renderMessage();

    await user.click(screen.getByRole('button', { name: akMT('reportModule.chat.actions.copy') }));

    expect(
      await screen.findByRole('button', { name: akMT('reportModule.chat.actions.copied') })
    ).toBeInTheDocument();
  });

  it('shows a delivered message as its text with the actions beneath', () => {
    renderMessage('delivered');

    expect(screen.getByText('Only Android')).toBeInTheDocument();

    expect(
      screen.getByRole('group', { name: akMT('reportModule.chat.actions.label') })
    ).toBeInTheDocument();
  });
});
