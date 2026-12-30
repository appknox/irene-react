import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { Billing, Subscription } from '.';

/*
  Both pages are whole screens of their own; this covers the router around
  them, so each stands in as the text its address should land on.
*/
vi.mock('@/features/billing/pages/billing', () => ({
  BillingPage: () => 'billing page',
}));

vi.mock('@/features/billing/pages/subscription', () => ({
  SubscriptionPage: () => 'subscription page',
}));

/** Puts the host at an address, the way it would be before the screen mounts. */
const hostIsAt = (pathname: string) => window.history.replaceState({}, '', pathname);

describe('the embedded billing screens', () => {
  beforeEach(() => {
    hostIsAt('/');
  });

  it('draws the billing page at the address the host serves it from', async () => {
    hostIsAt('/dashboard/billing');

    render(<Billing />);

    expect(await screen.findByText('billing page')).toBeInTheDocument();
  });

  it('draws the subscription page at its own address', async () => {
    hostIsAt('/dashboard/subscription');

    render(<Subscription />);

    expect(await screen.findByText('subscription page')).toBeInTheDocument();
  });

  /* The host mounts a screen only on its own route, so an address of another is its base. */
  it('opens billing where the address names another screen', async () => {
    hostIsAt('/dashboard/projects');

    render(<Billing />);

    expect(await screen.findByText('billing page')).toBeInTheDocument();
  });

  it('keeps the host query string, which the page reads nothing of', async () => {
    hostIsAt('/dashboard/billing?invoice=12');

    render(<Billing />);

    await screen.findByText('billing page');

    expect(window.location.search).toBe('?invoice=12');
  });
});
