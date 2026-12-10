import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { akMT } from '@irene/translations/intl';
import { configurationStore } from '@irene/api/stores/configuration';
import { clearStoredSession, storeSession } from '@irene/api/utils/session';
import { PrivacyEndpoints } from '@irene/api/services/privacy';

import { buildServerConfiguration, buildSession } from '@tests/factories';
import { mockOrganizationFeatures } from '@tests/organization';
import { renderAtRoute } from '@tests/render';
import { buildAPITestURL, server } from '@tests/server';

import { PRIVACY_REQUEST_KEY } from './storage';

const PRIVACY_MODULE = '/dashboard/privacy-module';

describe('privacy upselling', () => {
  beforeEach(() => {
    storeSession(buildSession());
    configurationStore.getState().setServerConfiguration(buildServerConfiguration());
    mockOrganizationFeatures({ privacy: false });
    window.localStorage.removeItem(PRIVACY_REQUEST_KEY);
  });

  afterEach(() => {
    clearStoredSession();
    window.localStorage.removeItem(PRIVACY_REQUEST_KEY);
    vi.restoreAllMocks();
  });

  it('describes the module to an organization without it', async () => {
    await renderAtRoute(PRIVACY_MODULE);

    expect(
      await screen.findByText(akMT('privacyModule.introducing'))
    ).toBeInTheDocument();

    expect(screen.getByText(akMT('privacyModule.overview'))).toBeInTheDocument();
  });

  it('lists the four things the module finds', async () => {
    await renderAtRoute(PRIVACY_MODULE);

    await waitFor(() =>
      expect(document.querySelectorAll('[data-test-privacy-upselling-feature]')).toHaveLength(4)
    );
  });

  it('asks support when the reader is interested', async () => {
    const asked = vi.fn();

    server.use(
      http.post(buildAPITestURL(PrivacyEndpoints.featureRequest()), () => {
        asked();

        return HttpResponse.json({ success: true });
      })
    );

    await renderAtRoute(PRIVACY_MODULE);

    await userEvent.click(await screen.findByRole('button', { name: akMT('imInterested') }));

    await waitFor(() => expect(asked).toHaveBeenCalled());

    expect(
      await screen.findByText(/Thanks for showing interest in Privacy Shield/)
    ).toBeInTheDocument();
  });

  it('remembers the ask for the next visit', async () => {
    server.use(
      http.post(buildAPITestURL(PrivacyEndpoints.featureRequest()), () =>
        HttpResponse.json({ success: true })
      )
    );

    await renderAtRoute(PRIVACY_MODULE);

    await userEvent.click(await screen.findByRole('button', { name: akMT('imInterested') }));

    await waitFor(() =>
      expect(window.localStorage.getItem(PRIVACY_REQUEST_KEY)).toBe('true')
    );
  });

  it('says so on a later visit without asking again', async () => {
    window.localStorage.setItem(PRIVACY_REQUEST_KEY, 'true');

    await renderAtRoute(PRIVACY_MODULE);

    expect(
      await screen.findByText(/Thanks for showing interest in Privacy Shield/)
    ).toBeInTheDocument();

    expect(
      screen.queryByRole('button', { name: akMT('imInterested') })
    ).not.toBeInTheDocument();
  });

  it('keeps the button when the ask fails', async () => {
    server.use(
      http.post(buildAPITestURL(PrivacyEndpoints.featureRequest()), () =>
        HttpResponse.json({ detail: 'nope' }, { status: 500 })
      )
    );

    await renderAtRoute(PRIVACY_MODULE);

    await userEvent.click(await screen.findByRole('button', { name: akMT('imInterested') }));

    expect(await screen.findByText(akMT('pleaseTryAgain'))).toBeInTheDocument();

    expect(window.localStorage.getItem(PRIVACY_REQUEST_KEY)).toBeNull();
  });
});
