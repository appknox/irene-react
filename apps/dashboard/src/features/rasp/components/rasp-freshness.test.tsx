import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { akMT } from '@irene/translations/intl';

import { renderWithProviders } from '@tests/render';

import { RaspFreshness } from './rasp-freshness';

const NOW = new Date('2026-12-18T09:14:20Z').getTime();

const updated = () => document.querySelector('[data-test-rasp-freshness-updated]');

describe('RaspFreshness', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
    vi.setSystemTime(NOW);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('says it is live and how many seconds ago the data arrived', () => {
    renderWithProviders(<RaspFreshness updatedAt={NOW - 12_000} />);

    expect(screen.getByText(akMT('rasp.common.live'))).toBeInTheDocument();
    expect(updated()).toHaveTextContent(akMT('rasp.common.updatedSecondsAgo', { seconds: 12 }));
  });

  it('keeps counting while nothing else on the page changes', () => {
    renderWithProviders(<RaspFreshness updatedAt={NOW - 12_000} />);

    act(() => vi.advanceTimersByTime(3000));

    expect(updated()).toHaveTextContent(akMT('rasp.common.updatedSecondsAgo', { seconds: 15 }));
  });

  it('counts in minutes after the first minute', () => {
    renderWithProviders(<RaspFreshness updatedAt={NOW - 150_000} />);

    expect(updated()).toHaveTextContent(akMT('rasp.common.updatedMinutesAgo', { minutes: 2 }));
  });

  it('says nothing has arrived yet before the first answer', () => {
    renderWithProviders(<RaspFreshness updatedAt={0} />);

    expect(updated()).toHaveTextContent(akMT('rasp.common.notUpdatedYet'));
  });

  it('offers no refresh when it is given nothing to refresh', () => {
    renderWithProviders(<RaspFreshness updatedAt={NOW} />);

    expect(
      screen.queryByRole('button', { name: akMT('rasp.common.refreshNow') })
    ).not.toBeInTheDocument();
  });

  it('reads the data again when the member refreshes', async () => {
    vi.useRealTimers();

    const onRefresh = vi.fn();

    renderWithProviders(<RaspFreshness updatedAt={Date.now()} onRefresh={onRefresh} />);

    await userEvent.click(screen.getByRole('button', { name: akMT('rasp.common.refreshNow') }));

    expect(onRefresh).toHaveBeenCalledOnce();
  });

  it('cannot be refreshed again while it is being refreshed', () => {
    renderWithProviders(<RaspFreshness updatedAt={NOW} isRefreshing onRefresh={vi.fn()} />);

    expect(screen.getByRole('button', { name: akMT('rasp.common.refreshNow') })).toBeDisabled();
  });
});
