import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { Suspense } from 'react';
import { afterEach, describe, expect, it } from 'vitest';

import { clearStoredSession, storeSession } from '@irene/api/utils/session';

import { ScreenContext } from './screen-context';

/*
  No module mocks: files share a module registry here (isolate: false), so a
  mock only applies if no other file imported the real module first. The
  session is driven through its own storage instead, which nothing else holds.
*/
function renderInContext() {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <Suspense fallback={<p>waiting</p>}>
        <ScreenContext>
          <p>screen</p>
        </ScreenContext>
      </Suspense>
    </QueryClientProvider>
  );
}

afterEach(() => {
  clearStoredSession();
});

describe('ScreenContext', () => {
  /* Which sections exist turns on the account's standing, so it waits for that. */
  it('holds the screen back until the organization is known', () => {
    storeSession({ token: 'tok', userId: 7, b64token: 'b64' });

    renderInContext();

    expect(screen.getByText('waiting')).toBeInTheDocument();
    expect(screen.queryByText('screen')).not.toBeInTheDocument();
  });

  it('draws the screen once the organization has been read', async () => {
    storeSession({ token: 'tok', userId: 7, b64token: 'b64' });

    renderInContext();

    expect(await screen.findByText('screen')).toBeInTheDocument();
  });

  /* Nothing to read for: the screen is the sign-in page's business, not this one's. */
  it('draws the screen when nobody is signed in', async () => {
    clearStoredSession();

    renderInContext();

    expect(await screen.findByText('screen')).toBeInTheDocument();
  });

  /* A context that cannot be read must not blank the host's page. */
  it('draws the screen even where the context cannot be read', async () => {
    storeSession({ token: 'tok', userId: 404, b64token: 'b64' });

    renderInContext();

    expect(await screen.findByText('screen')).toBeInTheDocument();
  });
});
