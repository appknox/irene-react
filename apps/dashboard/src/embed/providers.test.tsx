import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { formatWaitTime, rateLimitStore } from '@irene/api/stores/rate-limit';
import { akMT } from '@irene/translations/intl';

import { EmbedProviders } from './providers';

describe('EmbedProviders', () => {
  afterEach(() => {
    act(() => rateLimitStore.getState().clearThrottle());
  });

  it('renders what it is given', () => {
    render(
      <EmbedProviders>
        <p>embedded</p>
      </EmbedProviders>
    );

    expect(screen.getByText('embedded')).toBeInTheDocument();
  });

  it('brings the toaster, so a screen can report without the host wiring one', () => {
    render(
      <EmbedProviders>
        <p>embedded</p>
      </EmbedProviders>
    );

    /* It portals into the document, outside the element this app was given. */
    expect(document.querySelector('section[aria-label*="Notifications"]')).not.toBeNull();
  });

  /* Every screen leaves a 429 to this countdown, and the host's own never hears of it. */
  it('counts a rate limit down, so a throttled request is not met with silence', async () => {
    const lockTime = 90;

    render(
      <EmbedProviders>
        <p>embedded</p>
      </EmbedProviders>
    );

    act(() => rateLimitStore.getState().throttle({ detail: { lock_time: lockTime } }));

    const notice = `${akMT('rateLimitExceeded')} ${formatWaitTime(lockTime)}`;

    expect(await screen.findAllByText(notice)).toHaveLength(1);
  });
});
