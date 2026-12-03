import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { akMT } from '@irene/translations/intl';
import { TranslationsProvider } from '@irene/translations/provider';

import { AssistantSkeleton, ConversationSkeleton } from './assistant-skeleton';

describe('the answer skeleton', () => {
  it('has the shape of the report message: five table rows, three icon placeholders, three chips', () => {
    render(
      <TranslationsProvider>
        <AssistantSkeleton />
      </TranslationsProvider>
    );

    const skeleton = document.querySelector('[data-test-assistant-skeleton]');

    expect(skeleton?.querySelectorAll('.h-8\\.5')).toHaveLength(5);
    expect(skeleton?.querySelectorAll('.size-8')).toHaveLength(3);
    expect(skeleton?.querySelectorAll('.h-8.rounded-full')).toHaveLength(3);
  });

  it('says only that Luna is working, to a screen reader', () => {
    render(
      <TranslationsProvider>
        <ConversationSkeleton />
      </TranslationsProvider>
    );

    expect(screen.getByRole('status')).toHaveTextContent(akMT('reportModule.chat.thinking'));
  });
});
