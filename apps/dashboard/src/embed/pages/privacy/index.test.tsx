import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PrivacyEndpoints } from '@irene/api/services/privacy';
import { configurationStore } from '@irene/api/stores/configuration';
import { clearStoredSession, storeSession } from '@irene/api/utils/session';
import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';

import {
  buildPrivacyProject,
  buildServerConfiguration,
  buildSession,
  buildTracker,
} from '@tests/factories';

import { mockOrganizationFeatures } from '@tests/organization';
import { mockPrivacyAppDetails } from '@tests/privacy';
import { renderWithProviders } from '@tests/render';
import { buildAPITestURL, server } from '@tests/server';

import { PrivacyModule } from '.';

const PRIVACY_MODULE = '/dashboard/privacy-module';

/** Puts the host at an address, the way it would be before the screen mounts. */
const hostIsAt = (address: string) => window.history.replaceState({}, '', address);

/**
 * Answers the list with no rows, reporting what it was asked for.
 *
 * @returns The query string the list was asked for, filled in once the request lands.
 */
function mockEmptyAppList() {
  const asked: { params: URLSearchParams } = { params: new URLSearchParams() };

  server.use(
    http.get(buildAPITestURL(PrivacyEndpoints.projects()), ({ request }) => {
      asked.params = new URL(request.url).searchParams;

      return HttpResponse.json({ count: 0, next: null, previous: null, results: [] });
    })
  );

  return asked;
}

describe('the privacy module as a host mounts it', () => {
  beforeEach(() => {
    storeSession(buildSession());
    configurationStore.getState().setServerConfiguration(buildServerConfiguration());
    mockOrganizationFeatures({ privacy: true });
    hostIsAt(PRIVACY_MODULE);
  });

  afterEach(() => {
    clearStoredSession();
    hostIsAt('/');
    vi.restoreAllMocks();
  });

  it("draws its loading state while the app's record is being read", async () => {
    hostIsAt(`${PRIVACY_MODULE}/42/trackers`);

    const privacyProject = buildPrivacyProject({
      id: 42,
      latest_file_privacy_analysis_status: ENUMS.PM_STATUS.COMPLETED,
    });

    mockPrivacyAppDetails({
      privacyProject,
      trackers: [buildTracker({ name: 'Firebase Analytics' })],
    });

    /* The record is answered on release, so the loading state is read while it is in flight. */
    let answerRecord = () => {};

    const recordAnswered = new Promise<void>((resolve) => {
      answerRecord = resolve;
    });

    server.use(
      http.get(buildAPITestURL(PrivacyEndpoints.project(42)), async () => {
        await recordAnswered;

        return HttpResponse.json(privacyProject);
      })
    );

    renderWithProviders(<PrivacyModule />);

    await waitFor(() =>
      expect(document.querySelector('[data-test-privacy-loader]')).not.toBeNull()
    );

    answerRecord();

    expect(await screen.findByText('Firebase Analytics')).toBeInTheDocument();
  });

  it('narrows the list to what the address it opened at carries', async () => {
    hostIsAt(`${PRIVACY_MODULE}?app_limit=25&app_offset=25&app_platform=${ENUMS.PLATFORM.IOS}`);

    const asked = mockEmptyAppList();

    renderWithProviders(<PrivacyModule />);

    await waitFor(() => expect(asked.params.get('limit')).toBe('25'));

    expect(asked.params.get('offset')).toBe('25');
    expect(asked.params.get('platform')).toBe(String(ENUMS.PLATFORM.IOS));
  });

  it('writes what the reader narrows the list to into the address', async () => {
    mockEmptyAppList();

    renderWithProviders(<PrivacyModule />);

    await userEvent.click(await screen.findByLabelText(akMT('platform')));
    await userEvent.click(await screen.findByRole('option', { name: akMT('android') }));

    await waitFor(() =>
      expect(window.location.search).toContain(`app_platform=${ENUMS.PLATFORM.ANDROID}`)
    );

    expect(window.location.pathname).toBe(PRIVACY_MODULE);
  });

  it('asks the server for the list again once the address has been narrowed', async () => {
    const asked = mockEmptyAppList();

    renderWithProviders(<PrivacyModule />);

    await userEvent.click(await screen.findByLabelText(akMT('platform')));
    await userEvent.click(await screen.findByRole('option', { name: akMT('android') }));

    await waitFor(() => expect(asked.params.get('platform')).toBe(String(ENUMS.PLATFORM.ANDROID)));
  });

  it('writes the tab the reader chose into the address, so a reload opens on it', async () => {
    hostIsAt(`${PRIVACY_MODULE}/42/trackers`);

    mockPrivacyAppDetails({
      privacyProject: buildPrivacyProject({
        id: 42,
        latest_file_privacy_analysis_status: ENUMS.PM_STATUS.COMPLETED,
      }),

      trackers: [buildTracker({ name: 'Firebase Analytics' })],
    });

    renderWithProviders(<PrivacyModule />);

    expect(await screen.findByText('Firebase Analytics')).toBeInTheDocument();

    await userEvent.click(
      await screen.findByRole('tab', {
        name: new RegExp(akMT('privacyModule.dangerPerms')),
      })
    );

    await waitFor(() => expect(window.location.pathname).toBe(`${PRIVACY_MODULE}/42/danger-perms`));

    expect(document.querySelector('[data-test-privacy-tab-danger-perms]')).toHaveAttribute(
      'data-state',
      'active'
    );
  });

  it('opens the findings the address names, rather than the list', async () => {
    hostIsAt(`${PRIVACY_MODULE}/7/pii`);

    const asked: { ids: string[] } = { ids: [] };

    server.use(
      http.get(buildAPITestURL(PrivacyEndpoints.project(7)), () => {
        asked.ids.push('7');

        return HttpResponse.json(buildPrivacyProject({ id: 7 }));
      })
    );

    renderWithProviders(<PrivacyModule />);

    await waitFor(() => expect(asked.ids).toContain('7'));
  });
});
