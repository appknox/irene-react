import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { Marketplace } from '.';

/* The page is covered by its own tests; this covers the router around it. */
vi.mock('@/features/marketplace/pages/marketplace', () => ({
  MarketplacePage: () => 'marketplace page',
}));

/** Puts the host at an address, the way it would be before the screen mounts. */
const hostIsAt = (pathname: string) => window.history.replaceState({}, '', pathname);

describe('the embedded marketplace screen', () => {
  beforeEach(() => {
    hostIsAt('/');
  });

  it('draws the marketplace at the address the host serves it from', async () => {
    hostIsAt('/dashboard/marketplace');

    render(<Marketplace />);

    expect(await screen.findByText('marketplace page')).toBeInTheDocument();
  });

  /* The host mounts a screen only on its own route, so an address of another is its base. */
  it('opens the marketplace where the address names another screen', async () => {
    hostIsAt('/dashboard/projects');

    render(<Marketplace />);

    expect(await screen.findByText('marketplace page')).toBeInTheDocument();
  });

  it('keeps the host query string, which the page reads nothing of', async () => {
    hostIsAt('/dashboard/marketplace?from=email');

    render(<Marketplace />);

    await screen.findByText('marketplace page');

    expect(window.location.search).toBe('?from=email');
  });
});
