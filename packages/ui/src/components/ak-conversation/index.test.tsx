import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import {
  AkConversation,
  AkConversationContent,
  AkConversationEmptyState,
  AkConversationScrollButton,
} from '@irene/ui/ak-conversation';

describe('AkConversation', () => {
  it('reads as a log of its messages', () => {
    render(
      <AkConversation>
        <AkConversationContent>
          <p>First message</p>
        </AkConversationContent>
      </AkConversation>
    );

    expect(screen.getByRole('log')).toHaveTextContent('First message');
  });

  it('shows the title and description of an empty conversation', () => {
    render(<AkConversationEmptyState title="Nothing yet" description="Ask a question" />);

    expect(screen.getByRole('heading', { name: 'Nothing yet' })).toBeInTheDocument();
    expect(screen.getByText('Ask a question')).toBeInTheDocument();
  });

  it('lets children replace the default empty state', () => {
    render(
      <AkConversationEmptyState title="Nothing yet">
        <p>Try an example</p>
      </AkConversationEmptyState>
    );

    expect(screen.getByText('Try an example')).toBeInTheDocument();
    expect(screen.queryByText('Nothing yet')).not.toBeInTheDocument();
  });

  it('shows an icon above the title of an empty conversation', () => {
    render(
      <AkConversationEmptyState title="Nothing yet" icon={<span role="img" aria-label="Chat" />} />
    );

    expect(screen.getByRole('img', { name: 'Chat' })).toBeInTheDocument();
  });

  it('offers no way back to the newest message while the reader is already at it', () => {
    render(
      <AkConversation>
        <AkConversationScrollButton aria-label="Scroll to the newest message" />
      </AkConversation>
    );

    expect(
      screen.queryByRole('button', { name: 'Scroll to the newest message' })
    ).not.toBeInTheDocument();
  });

  it('brings a reader scrolled away back to the newest message, then hides the way back', async () => {
    render(
      <AkConversation initial={false}>
        <AkConversationScrollButton aria-label="Scroll to the newest message" />
      </AkConversation>
    );

    await userEvent.click(screen.getByRole('button', { name: 'Scroll to the newest message' }));

    expect(
      screen.queryByRole('button', { name: 'Scroll to the newest message' })
    ).not.toBeInTheDocument();
  });
});
