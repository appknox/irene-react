import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { TranslationsProvider } from '@irene/translations/provider';

import { MessageAction, MessageActions } from './message-actions';

describe('MessageActions', () => {
  it('groups its actions under a name and runs the one that is clicked', async () => {
    const onClick = vi.fn();

    render(
      <TranslationsProvider>
        <MessageActions label="Message actions">
          <MessageAction label="Do it" icon="material-symbols:replay" onClick={onClick} />
        </MessageActions>
      </TranslationsProvider>
    );

    await userEvent.click(screen.getByRole('button', { name: 'Do it' }));

    expect(screen.getByRole('group', { name: 'Message actions' })).toBeInTheDocument();
    expect(onClick).toHaveBeenCalledOnce();
  });
});
