import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';
import { configurationStore } from '@irene/api/stores/configuration';
import { clearStoredSession, storeSession } from '@irene/api/utils/session';
import { FileEndpoints } from '@irene/api/services/file';
import { OrganizationEndpoints } from '@irene/api/services/organization/endpoints';
import { PrivacyEndpoints } from '@irene/api/services/privacy';
import { ProjectEndpoints } from '@irene/api/services/project';

import {
  buildPrivacyProject,
  buildPrivacyRowFile,
  buildPrivacyRowProject,
  buildServerConfiguration,
  buildSession,
  buildTracker,
} from '@tests/factories';

import { mockOrganizationFeatures } from '@tests/organization';
import { mockPrivacyAppDetails } from '@tests/privacy';
import { renderWithProviders } from '@tests/render';
import { buildAPITestURL, server } from '@tests/server';

import { PrivacyAppListPage } from '.';
import { PrivacyAppDetailsPage } from './app-details';

/*
  The pages as a host renders them: no router, and no navigation handed in. The
  address a row points at is the host's, so the link still has to be right.
*/
describe('the privacy pages inside a host', () => {
  beforeEach(() => {
    storeSession(buildSession());
    configurationStore.getState().setServerConfiguration(buildServerConfiguration());
    mockOrganizationFeatures({ privacy: true }, { pii: true });
  });

  afterEach(() => {
    clearStoredSession();
    vi.restoreAllMocks();
  });

  it('leaves a row unpressable where the host hands it nowhere to go', async () => {
    server.use(
      http.get(buildAPITestURL(PrivacyEndpoints.projects()), () =>
        HttpResponse.json({
          count: 1,
          next: null,
          previous: null,

          results: [
            buildPrivacyProject({
              id: 7,
              project: 11,
              latest_file: 22,
              latest_file_privacy_analysis_status: ENUMS.PM_STATUS.COMPLETED,
            }),
          ],
        })
      ),

      http.get(buildAPITestURL(ProjectEndpoints.detail(11)), () =>
        HttpResponse.json(buildPrivacyRowProject({ id: 11 }))
      ),

      http.get(buildAPITestURL(FileEndpoints.detail(22)), () =>
        HttpResponse.json(buildPrivacyRowFile({ id: 22, name: 'Ledger' }))
      ),

      http.get(`*/${OrganizationEndpoints.aiFeatures('*')}`, () =>
        HttpResponse.json({ reporting: false, pii: false, knoxiq: false, ai_dast: false })
      )
    );

    renderWithProviders(<PrivacyAppListPage />);

    expect(await screen.findByText('Ledger')).toBeInTheDocument();

    const row = document.querySelector('[data-slot="table-row"]');

    expect(row).not.toHaveAttribute('tabindex');
    expect(row).not.toHaveClass('cursor-pointer');
  });

  it('remembers the tab itself where the host names none', async () => {
    mockPrivacyAppDetails({
      privacyProject: buildPrivacyProject({
        id: 42,
        latest_file_privacy_analysis_status: ENUMS.PM_STATUS.COMPLETED,
      }),

      trackers: [buildTracker({ name: 'Firebase Analytics' })],
    });

    renderWithProviders(<PrivacyAppDetailsPage privacyProjectId={42} />);

    expect(await screen.findByText('Firebase Analytics')).toBeInTheDocument();

    await userEvent.click(
      await screen.findByRole('tab', {
        name: new RegExp(String(akMT('privacyModule.dangerPerms'))),
      })
    );

    await waitFor(() =>
      expect(document.querySelector('[data-test-privacy-trackers-list]')).toBeNull()
    );
  });
});
