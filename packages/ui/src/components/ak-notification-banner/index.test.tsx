import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { AkNotificationBanner, type AkNotificationBannerMessage } from '.';

const buildMessages = (): AkNotificationBannerMessage[] => [
  { id: 'pii', icon: 'material-symbols:warning', color: 'error', message: 'Complete the API scan' },
  {
    id: 'geo',
    icon: 'material-symbols:error',
    color: 'warning',
    message: 'Check the server locations',
  },
  {
    id: 'seen',
    icon: 'material-symbols:check-circle',
    color: 'success',
    message: 'Personal data was updated',
  },
];

const bannerPart = (slot: string) =>
  document.querySelector(`[data-slot="notification-banner-${slot}"]`);

const pager = () => bannerPart('position');
const nextButton = () => screen.getByRole('button', { name: 'Next' });
const previousButton = () => screen.getByRole('button', { name: 'Previous' });

const renderBanner = (messages: AkNotificationBannerMessage[], onClose = vi.fn()) => {
  render(<AkNotificationBanner messages={messages} onClose={onClose} />);

  return onClose;
};

describe('AkNotificationBanner', () => {
  it('shows the first message of the list', () => {
    renderBanner(buildMessages());

    expect(screen.getByText('Complete the API scan')).toBeInTheDocument();
    expect(screen.queryByText('Check the server locations')).not.toBeInTheDocument();
  });

  it('counts the message being read against the whole list', () => {
    renderBanner(buildMessages());

    expect(pager()).toHaveTextContent('1 / 3');
  });

  it('shows the next message when the reader steps forward', async () => {
    renderBanner(buildMessages());

    await userEvent.click(nextButton());

    expect(screen.getByText('Check the server locations')).toBeInTheDocument();
    expect(pager()).toHaveTextContent('2 / 3');
  });

  it('swaps the message text in place, keeping the same element', async () => {
    renderBanner(buildMessages());

    const message = bannerPart('message');

    await userEvent.click(nextButton());

    expect(bannerPart('message')).toBe(message);
    expect(message).toHaveTextContent('Check the server locations');
  });

  it('offers no way back from the first message, and none on from the last', async () => {
    renderBanner(buildMessages());

    expect(previousButton()).toBeDisabled();

    await userEvent.click(nextButton());
    await userEvent.click(nextButton());

    expect(nextButton()).toBeDisabled();
  });

  it('draws no pager for a single message, since there is nowhere to step', () => {
    renderBanner([buildMessages()[0] as AkNotificationBannerMessage]);

    expect(screen.queryByRole('button', { name: 'Next' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Previous' })).not.toBeInTheDocument();
  });

  it('colours the mark by how serious the message is', async () => {
    renderBanner(buildMessages());

    const block = () => bannerPart('message')?.firstElementChild;

    expect(block()).toHaveClass('bg-danger');

    await userEvent.click(nextButton());

    expect(block()).toHaveClass('bg-warning');

    await userEvent.click(nextButton());

    expect(block()).toHaveClass('bg-success');
  });

  it('takes itself down once it has nothing left to say', () => {
    const onClose = renderBanner([]);

    expect(onClose).toHaveBeenCalled();
    expect(bannerPart('message')).toBeNull();
  });

  it('closes when the reader dismisses it', async () => {
    const onClose = renderBanner(buildMessages());

    await userEvent.click(screen.getByRole('button', { name: 'Close' }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
