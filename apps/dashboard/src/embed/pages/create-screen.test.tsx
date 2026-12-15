import { Link, redirect } from '@tanstack/react-router';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createEmbeddedScreen } from './create-screen';

/* Real addresses from this app's route tree, so a `Link` below types against it. */
const BASE = '/dashboard/sbom';
const LIST = `${BASE}/apps`;
const ARCHIVE = `${BASE}/component-inventory`;
const DETAILS = `${BASE}/apps/$sbomProjectId/scans/$sbomFileId`;
const HANDED_OVER = `${BASE}/settings`;

/** Puts the host at an address, the way it would be before the screen mounts. */
const hostIsAt = (pathname: string) => window.history.replaceState({}, '', pathname);

/** A screen of two tabs and a page below them, declared the way a migration would. */
const ScreenUnderTest = createEmbeddedScreen({
  basePath: BASE,
  defaultPath: LIST,
  handedOverPaths: [HANDED_OVER],

  /* The page below the list is a route of the host's own, as a details page is. */
  hostRouteOf: (pathname) => (pathname.startsWith(`${LIST}/`) ? 'one' : 'list'),

  pages: [
    {
      path: 'apps',
      staticData: { pageTitle: () => 'the list' },
      component: function ListPage() {
        return (
          <Link to={DETAILS} params={{ sbomProjectId: '3', sbomFileId: '7' }}>
            open the details
          </Link>
        );
      },
    },
    {
      path: 'apps/$sbomProjectId/scans/$sbomFileId',
      component: function DetailsPage() {
        return <p>the details</p>;
      },
    },
    {
      path: 'component-inventory',
      component: function ArchivePage() {
        return <p>the archive</p>;
      },
    },
  ],
});

beforeEach(() => {
  hostIsAt(LIST);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('a screen built from a declaration', () => {
  it('opens at the address the host is already at', async () => {
    hostIsAt(ARCHIVE);

    render(<ScreenUnderTest />);

    expect(await screen.findByText('the archive')).toBeInTheDocument();
  });

  it('opens at its own first page where the host is somewhere else entirely', async () => {
    hostIsAt('/dashboard/projects');

    render(<ScreenUnderTest />);

    expect(await screen.findByText('open the details')).toBeInTheDocument();
    await waitFor(() => expect(window.location.pathname).toBe(LIST));
  });

  /* The settings are a screen of their own, so this one must not claim their address. */
  it('leaves a branch handed to another screen alone', async () => {
    hostIsAt(HANDED_OVER);

    render(<ScreenUnderTest />);

    expect(await screen.findByText('open the details')).toBeInTheDocument();
  });

  /* What a page says about itself reaches the route, which the browser tab reads. */
  it('passes a page its static data', async () => {
    render(<ScreenUnderTest />);

    await screen.findByText('open the details');

    await waitFor(() => expect(document.title).toContain('the list'));
  });

  /* Moving between a screen's pages transitions nothing in the host, so its title stands still. */
  it('names the open page ahead of what the host set', async () => {
    document.title = 'Privacy Shield | Appknox';

    render(<ScreenUnderTest />);

    await screen.findByText('open the details');

    await waitFor(() => expect(document.title).toBe('the list | Privacy Shield | Appknox'));
  });

  /* An index that only redirects has no component of its own. */
  it('lets a page send the reader on instead of drawing', async () => {
    const WithIndex = createEmbeddedScreen({
      basePath: BASE,
      defaultPath: LIST,

      pages: [
        {
          path: '/',
          beforeLoad: () => {
            throw redirect({ to: ARCHIVE, replace: true });
          },
        },
        { path: 'apps', component: () => <p>the list</p> },
        { path: 'component-inventory', component: () => <p>the archive</p> },
      ],
    });

    hostIsAt(BASE);

    render(<WithIndex />);

    expect(await screen.findByText('the archive')).toBeInTheDocument();
  });

  /* Under the base, but no page of the screen's: it opens the first rather than nothing. */
  it('sends an address it has no page for to its first page', async () => {
    hostIsAt(`${BASE}/no-such-page`);

    render(<ScreenUnderTest />);

    expect(await screen.findByText('open the details')).toBeInTheDocument();
    await waitFor(() => expect(window.location.pathname).toBe(LIST));
  });

  /* Back and Forward name an address, and the screen opens the page it names. */
  it('opens the page the address stepped to names', async () => {
    render(<ScreenUnderTest />);

    await screen.findByText('open the details');

    window.history.replaceState({}, '', ARCHIVE);
    window.dispatchEvent(new PopStateEvent('popstate'));

    expect(await screen.findByText('the archive')).toBeInTheDocument();
  });

  /* The host draws its own pages, so stepping onto one must leave this screen alone. */
  it('leaves an address it draws no page for to the host', async () => {
    render(<ScreenUnderTest />);

    await screen.findByText('open the details');

    window.history.replaceState({}, '', '/dashboard/projects');
    window.dispatchEvent(new PopStateEvent('popstate'));

    expect(await screen.findByText('open the details')).toBeInTheDocument();
  });

  /* A page in its own right, so Back returns to the list it was opened from. */
  it('pushes the address when a page crosses into another of the host routes', async () => {
    const user = userEvent.setup();
    const push = vi.spyOn(window.history, 'pushState');

    render(<ScreenUnderTest />);

    await user.click(await screen.findByText('open the details'));

    expect(await screen.findByText('the details')).toBeInTheDocument();

    await waitFor(() =>
      expect(push).toHaveBeenCalledWith(expect.anything(), '', `${LIST}/3/scans/7`)
    );
  });
});
