import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import {
  AkConversation,
  AkConversationContent,
  AkConversationEmptyState,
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
});
