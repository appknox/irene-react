import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { akMT } from '@irene/translations/intl';
import { TranslationsProvider } from '@irene/translations/provider';

import { buildConversationMessage } from '@tests/factories';

import { MessageQueue } from './message-queue';

const renderQueue = (
  messages = [
    buildConversationMessage({ id: 4, text: 'then email it', status: 'queued', mode: 'queue' }),
  ]
) => {
  const handlers = {
    onEdit: vi.fn(),
    onRemove: vi.fn(),
    onSendNow: vi.fn(),
  };

  render(
    <TranslationsProvider>
      <MessageQueue messages={messages} {...handlers} />
    </TranslationsProvider>
  );

  return handlers;
};

describe('MessageQueue', () => {
  it('draws nothing while nothing waits', () => {
    renderQueue([]);

    expect(
      screen.queryByRole('region', { name: akMT('reportModule.chat.queue.title') })
    ).not.toBeInTheDocument();
  });

  it('removes a queued message', async () => {
    const { onRemove } = renderQueue();

    await userEvent.click(
      screen.getByRole('button', {
        name: akMT('reportModule.chat.queue.remove', { text: 'then email it' }),
      })
    );

    expect(onRemove).toHaveBeenCalledWith(4);
  });

  it('sends a queued message now', async () => {
    const { onSendNow } = renderQueue();

    await userEvent.click(
      screen.getByRole('button', {
        name: akMT('reportModule.chat.queue.sendNow', { text: 'then email it' }),
      })
    );

    expect(onSendNow).toHaveBeenCalledWith(4);
  });

  it('hands a queued message to the composer to edit', async () => {
    const { onEdit } = renderQueue();

    await userEvent.click(
      screen.getByRole('button', {
        name: akMT('reportModule.chat.queue.edit', { text: 'then email it' }),
      })
    );

    expect(onEdit).toHaveBeenCalledWith(expect.objectContaining({ id: 4, text: 'then email it' }));
  });

  it('lets a steering message not yet read be removed only', () => {
    renderQueue([
      buildConversationMessage({ id: 5, text: 'only critical', status: 'pending', mode: 'send' }),
    ]);

    expect(screen.getByText(akMT('reportModule.chat.posted.pending'))).toBeInTheDocument();

    expect(
      screen.getByRole('button', {
        name: akMT('reportModule.chat.queue.remove', { text: 'only critical' }),
      })
    ).toBeInTheDocument();

    expect(
      screen.queryByRole('button', {
        name: akMT('reportModule.chat.queue.edit', { text: 'only critical' }),
      })
    ).not.toBeInTheDocument();

    expect(
      screen.queryByRole('button', {
        name: akMT('reportModule.chat.queue.sendNow', { text: 'only critical' }),
      })
    ).not.toBeInTheDocument();
  });
});
