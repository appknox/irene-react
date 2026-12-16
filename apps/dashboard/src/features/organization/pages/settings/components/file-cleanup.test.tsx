import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { Fragment } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';

import { OrganizationEndpoints } from '@irene/api/services/organization/endpoints';
import { organizationStore } from '@irene/api/stores/organization';
import { clearStoredSession, storeSession } from '@irene/api/utils/session';
import { akMT } from '@irene/translations/intl';
import { AkToaster } from '@irene/ui/ak-toaster';

import {
  buildOrganization,
  buildOrganizationCleanup,
  buildOrganizationCleanupPreference,
  buildOrganizationMe,
  buildOrganizationUser,
  buildSession,
} from '@tests/factories';

import { renderAtAddress } from '@tests/render';
import { server } from '@tests/server';

import { FileCleanupPanel } from './file-cleanup';

const SETTINGS_ADDRESS = '/dashboard/organization/settings';

const markerFor = (name: string) => document.querySelector(`[data-test-${name}]`);

/** A page holding the rows it is given. */
const pageOf = (results: unknown[]) => ({
  count: results.length,
  next: null,
  previous: null,
  results,
});

/** Answers the preference endpoint with a preference of this shape. */
const withPreference = (overrides: Parameters<typeof buildOrganizationCleanupPreference>[0]) =>
  server.use(
    http.get(`*/${OrganizationEndpoints.cleanupPreference('*')}`, () =>
      HttpResponse.json(buildOrganizationCleanupPreference(overrides))
    )
  );

/** Answers the preference endpoint with a failure of this status. */
const withPreferenceFailure = (status: number) =>
  server.use(
    http.get(`*/${OrganizationEndpoints.cleanupPreference('*')}`, () =>
      HttpResponse.json({ detail: 'nope' }, { status })
    )
  );

/** Answers the cleanups endpoint with these cleanups. */
const withCleanups = (cleanups: unknown[]) =>
  server.use(
    http.get(`*/${OrganizationEndpoints.cleanups('*')}`, () => HttpResponse.json(pageOf(cleanups)))
  );

const renderPanel = () =>
  renderAtAddress(
    <Fragment>
      <FileCleanupPanel />

      <AkToaster />
    </Fragment>,
    SETTINGS_ADDRESS
  );

/** Opens the panel and waits for the section it draws. */
const openPanel = async () => {
  const rendered = renderPanel();

  await waitFor(() => expect(markerFor('org-file-cleanup')).not.toBeNull());

  return rendered;
};

beforeEach(() => {
  clearStoredSession();
  storeSession(buildSession());

  organizationStore
    .getState()
    .select(buildOrganization({ id: 42 }), buildOrganizationMe({ is_owner: true }));

  server.use(
    http.get(`*/${OrganizationEndpoints.user('*', '*')}`, () =>
      HttpResponse.json(buildOrganizationUser({ username: 'ada' }))
    )
  );
});

describe('whether old binaries are cleaned up', () => {
  it('leaves the section out for an organization the feature is not set up for', async () => {
    withPreferenceFailure(404);

    renderPanel();

    await waitFor(() => expect(markerFor('org-file-cleanup')).toBeNull());
  });

  it('leaves the section out while the preference has not been read', async () => {
    withPreferenceFailure(500);

    renderPanel();

    await waitFor(() => expect(markerFor('org-file-cleanup')).toBeNull());
  });

  it('describes the feature without its controls while cleanup is off', async () => {
    withPreference({ is_enabled: false });

    await openPanel();

    expect(markerFor('org-file-cleanup-description')).not.toBeNull();
    expect(markerFor('org-file-cleanup-files-to-keep')).toBeNull();
    expect(markerFor('org-file-cleanup-run')).toBeNull();
  });

  it('shows the count kept and the last activity while cleanup is on', async () => {
    withPreference({
      is_enabled: true,
      files_to_keep: 7,
      last_cleaned_at: '2025-03-04T10:00:00Z',
    });

    await openPanel();

    expect(markerFor('org-file-cleanup-files-to-keep')).toHaveValue(7);
    expect(markerFor('org-file-cleanup-last-activity')).not.toHaveTextContent('-');
  });

  it('writes a dash for an organization nothing has been cleaned for yet', async () => {
    withPreference({ is_enabled: true, last_cleaned_at: null });

    await openPanel();

    expect(markerFor('org-file-cleanup-last-activity')).toHaveTextContent('-');
  });
});

describe('changing the cleanup preference', () => {
  it('saves the current count when the feature is turned on', async () => {
    const user = userEvent.setup();

    let sent: unknown = null;

    withPreference({ is_enabled: false, files_to_keep: 9 });

    server.use(
      http.put(`*/${OrganizationEndpoints.cleanupPreference('*')}`, async ({ request }) => {
        sent = await request.json();

        return HttpResponse.json(
          buildOrganizationCleanupPreference({ is_enabled: true, files_to_keep: 9 })
        );
      })
    );

    await openPanel();

    await user.click(markerFor('org-file-cleanup-toggle') as HTMLElement);

    await waitFor(() => expect(sent).toEqual({ is_enabled: true, files_to_keep: 9 }));

    expect(await screen.findByText(akMT('fileCleanup.msg.saveSuccess'))).toBeInTheDocument();
  });

  it('reports the reason the save was refused', async () => {
    const user = userEvent.setup();

    withPreference({ is_enabled: false });

    server.use(
      http.put(`*/${OrganizationEndpoints.cleanupPreference('*')}`, () =>
        HttpResponse.json({ detail: 'cleanup is locked' }, { status: 400 })
      )
    );

    await openPanel();

    await user.click(markerFor('org-file-cleanup-toggle') as HTMLElement);

    expect(await screen.findByText('cleanup is locked')).toBeInTheDocument();
  });

  it('refuses a count outside the range the feature allows', async () => {
    const user = userEvent.setup();

    withPreference({ is_enabled: true, files_to_keep: 10 });

    await openPanel();

    await user.clear(markerFor('org-file-cleanup-files-to-keep') as HTMLElement);
    await user.type(markerFor('org-file-cleanup-files-to-keep') as HTMLElement, '1');

    expect(markerFor('org-file-cleanup-save')).toBeDisabled();

    expect(
      screen.getByText(akMT('fileCleanup.filesToKeepError', { min: 2, max: 50 }))
    ).toBeInTheDocument();
  });

  it('refuses a count above the range the feature allows', async () => {
    const user = userEvent.setup();

    withPreference({ is_enabled: true, files_to_keep: 10 });

    await openPanel();

    await user.clear(markerFor('org-file-cleanup-files-to-keep') as HTMLElement);
    await user.type(markerFor('org-file-cleanup-files-to-keep') as HTMLElement, '99');

    expect(markerFor('org-file-cleanup-save')).toBeDisabled();
  });

  it('sends the count typed in', async () => {
    const user = userEvent.setup();

    let sent: unknown = null;

    withPreference({ is_enabled: true, files_to_keep: 10 });

    server.use(
      http.put(`*/${OrganizationEndpoints.cleanupPreference('*')}`, async ({ request }) => {
        sent = await request.json();

        return HttpResponse.json(buildOrganizationCleanupPreference({ is_enabled: true }));
      })
    );

    await openPanel();

    await user.clear(markerFor('org-file-cleanup-files-to-keep') as HTMLElement);
    await user.type(markerFor('org-file-cleanup-files-to-keep') as HTMLElement, '25');

    await user.click(markerFor('org-file-cleanup-save') as HTMLElement);

    await waitFor(() => expect(sent).toEqual({ is_enabled: true, files_to_keep: 25 }));
  });
});

describe('running a cleanup by hand', () => {
  it('reports the cleanup it started', async () => {
    const user = userEvent.setup();

    withPreference({ is_enabled: true });
    withCleanups([]);

    server.use(
      http.post(`*/${OrganizationEndpoints.cleanups('*')}`, () =>
        HttpResponse.json(buildOrganizationCleanup())
      )
    );

    await openPanel();

    await user.click(markerFor('org-file-cleanup-run') as HTMLElement);

    expect(await screen.findByText(akMT('fileCleanup.msg.triggerSuccess'))).toBeInTheDocument();
  });

  it('reports the reason the cleanup was refused', async () => {
    const user = userEvent.setup();

    withPreference({ is_enabled: true });
    withCleanups([]);

    server.use(
      http.post(`*/${OrganizationEndpoints.cleanups('*')}`, () =>
        HttpResponse.json({ detail: 'a cleanup is already running' }, { status: 400 })
      )
    );

    await openPanel();

    await user.click(markerFor('org-file-cleanup-run') as HTMLElement);

    expect(await screen.findByText('a cleanup is already running')).toBeInTheDocument();
  });
});

describe('the cleanups that have run', () => {
  /** Opens the modal that holds the list. */
  const openList = async () => {
    const user = userEvent.setup();

    withPreference({ is_enabled: true });

    await openPanel();

    await user.click(markerFor('org-file-cleanup-view-list') as HTMLElement);

    await waitFor(() => expect(markerFor('org-cleanup-list')).not.toBeNull());

    return user;
  };

  it('says so where no cleanup has run', async () => {
    withCleanups([]);

    await openList();

    await waitFor(() => expect(markerFor('org-cleanup-list-empty')).not.toBeNull());
  });

  it('names who asked for a cleanup that was run by hand', async () => {
    withCleanups([
      buildOrganizationCleanup({
        id: 1,
        type: 'Manual',
        user: 7,
        projects: [{ package_name: 'com.example.app', cleaned_files_count: 4 }],
      }),
    ]);

    await openList();

    expect(await screen.findByText('ada')).toBeInTheDocument();
    expect(screen.getByText(akMT('manual'))).toBeInTheDocument();
    expect(screen.getByText(/com\.example\.app \(4/)).toBeInTheDocument();
  });

  it('calls a cleanup the schedule ran automatic', async () => {
    withCleanups([buildOrganizationCleanup({ id: 2, type: 'Automatic', user: null })]);

    await openList();

    expect(await screen.findByText(akMT('automatic'))).toBeInTheDocument();
  });

  it('reads the next page of cleanups', async () => {
    const offsets: Array<string | null> = [];

    server.use(
      http.get(`*/${OrganizationEndpoints.cleanups('*')}`, ({ request }) => {
        offsets.push(new URL(request.url).searchParams.get('offset'));

        return HttpResponse.json({
          count: 30,
          next: null,
          previous: null,
          results: [buildOrganizationCleanup({ id: 3 })],
        });
      })
    );

    const user = await openList();

    await user.click(await screen.findByRole('button', { name: akMT('next') }));

    await waitFor(() => expect(offsets).toContain('10'));
  });
});

describe('what a refusal with no reason reads as', () => {
  it('stands in a reason where the save carries none', async () => {
    const user = userEvent.setup();

    withPreference({ is_enabled: false });

    server.use(
      http.put(`*/${OrganizationEndpoints.cleanupPreference('*')}`, () => HttpResponse.error())
    );

    await openPanel();

    await user.click(markerFor('org-file-cleanup-toggle') as HTMLElement);

    expect(await screen.findByText(akMT('fileCleanup.msg.saveError'))).toBeInTheDocument();
  });

  it('stands in a reason where the cleanup carries none', async () => {
    const user = userEvent.setup();

    withPreference({ is_enabled: true });
    withCleanups([]);

    server.use(http.post(`*/${OrganizationEndpoints.cleanups('*')}`, () => HttpResponse.error()));

    await openPanel();

    await user.click(markerFor('org-file-cleanup-run') as HTMLElement);

    expect(await screen.findByText(akMT('fileCleanup.msg.triggerError'))).toBeInTheDocument();
  });
});
