import { faker } from '@faker-js/faker';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { OrganizationEndpoints } from '@irene/api/services/organization/endpoints';
import { StoreReleaseReadinessEndpoints } from '@irene/api/services/store-release-readiness';
import { configurationStore } from '@irene/api/stores/configuration';
import { clearStoredSession, storeSession } from '@irene/api/utils/session';
import { HTTP_STATUS_CODES } from '@irene/constants';
import { akMT } from '@irene/translations/intl';

import { STORE_RELEASE_READINESS_REQUEST_KEY } from '@/features/store-release-readiness/utils/upsell-storage';
import { buildOrganization, buildServerConfiguration, buildSession } from '@tests/factories';
import { mockOrganizationFeatures } from '@tests/organization';
import { renderAtRoute } from '@tests/render';
import { buildAPITestURL, server } from '@tests/server';

const STORE_RELEASE_READINESS = '/dashboard/store-release-readiness';

/** The thank-you that replaces the contact button. */
const thankYou = () =>
  document.querySelector('[data-test-store-release-readiness-upselling-success]');

/** Answers the organization list with one that lacks the feature and withholds the upsell. */
const mockOrganizationHidingUpsell = () => {
  const organization = buildOrganization();

  server.use(
    http.get(`*/${OrganizationEndpoints.list()}`, () =>
      HttpResponse.json({
        count: 1,
        next: null,
        previous: null,
        results: [
          {
            ...organization,
            hide_upsell_features: true,
            features: { ...organization.features, store_release_readiness: false },
          },
        ],
      })
    )
  );
};

describe('store release readiness layout', () => {
  beforeEach(() => {
    storeSession(buildSession());
    configurationStore.getState().setServerConfiguration(buildServerConfiguration());
    mockOrganizationFeatures({ store_release_readiness: false });
    window.localStorage.removeItem(STORE_RELEASE_READINESS_REQUEST_KEY);
  });

  afterEach(() => {
    clearStoredSession();
    window.localStorage.removeItem(STORE_RELEASE_READINESS_REQUEST_KEY);
  });

  it('sends an organization that hides the upsell to projects', async () => {
    mockOrganizationHidingUpsell();

    const { router } = await renderAtRoute(STORE_RELEASE_READINESS);

    await waitFor(() => expect(router.state.location.pathname).toBe('/dashboard/projects'));
  });

  it('shows the upsell when the organization lacks the feature', async () => {
    await renderAtRoute(STORE_RELEASE_READINESS);

    expect(await screen.findByText(akMT('storeReleaseReadiness.introducing'))).toBeInTheDocument();

    expect(screen.getByText(akMT('storeReleaseReadiness.overview'))).toBeInTheDocument();

    expect(
      document.querySelectorAll('[data-test-store-release-readiness-upselling-feature]')
    ).toHaveLength(3);

    [
      akMT('storeReleaseReadiness.features.1'),
      akMT('storeReleaseReadiness.features.2'),
      akMT('storeReleaseReadiness.features.3'),
    ].forEach((feature) => expect(screen.getByText(feature)).toBeInTheDocument());
  });

  it('leaves the upsell out for an organization that has the feature', async () => {
    mockOrganizationFeatures({ store_release_readiness: true });

    const { router } = await renderAtRoute(STORE_RELEASE_READINESS);

    await waitFor(() => expect(router.state.location.pathname).toBe(STORE_RELEASE_READINESS));

    expect(screen.queryByText(akMT('storeReleaseReadiness.introducing'))).not.toBeInTheDocument();
  });

  it('remembers a contact request across visits', async () => {
    window.localStorage.setItem(STORE_RELEASE_READINESS_REQUEST_KEY, 'true');

    await renderAtRoute(STORE_RELEASE_READINESS);

    await waitFor(() => expect(thankYou()).toBeInTheDocument());

    expect(screen.queryByRole('button', { name: akMT('imInterested') })).not.toBeInTheDocument();
  });

  it('shows the thank-you after contacting', async () => {
    server.use(
      http.post(buildAPITestURL(StoreReleaseReadinessEndpoints.featureRequest()), () =>
        HttpResponse.json({ success: true })
      )
    );

    await renderAtRoute(STORE_RELEASE_READINESS);

    await userEvent.click(await screen.findByRole('button', { name: akMT('imInterested') }));

    await waitFor(() => expect(thankYou()).toBeInTheDocument());

    expect(window.localStorage.getItem(STORE_RELEASE_READINESS_REQUEST_KEY)).toBe('true');
  });

  it('keeps the button after a refused request and shows the server message', async () => {
    const detail = faker.lorem.sentence();

    server.use(
      http.post(buildAPITestURL(StoreReleaseReadinessEndpoints.featureRequest()), () =>
        HttpResponse.json({ detail }, { status: 400 })
      )
    );

    await renderAtRoute(STORE_RELEASE_READINESS);

    await userEvent.click(await screen.findByRole('button', { name: akMT('imInterested') }));

    expect(await screen.findByText(detail)).toBeInTheDocument();

    expect(screen.getByRole('button', { name: akMT('imInterested') })).toBeInTheDocument();

    expect(window.localStorage.getItem(STORE_RELEASE_READINESS_REQUEST_KEY)).toBeNull();
  });

  it('leaves a rate-limited request to the countdown', async () => {
    const detail = faker.lorem.sentence();
    let refused = false;

    server.use(
      http.post(buildAPITestURL(StoreReleaseReadinessEndpoints.featureRequest()), () => {
        refused = true;

        return HttpResponse.json({ detail }, { status: HTTP_STATUS_CODES.TOO_MANY_REQUESTS });
      })
    );

    await renderAtRoute(STORE_RELEASE_READINESS);

    await userEvent.click(await screen.findByRole('button', { name: akMT('imInterested') }));

    await waitFor(() => expect(refused).toBe(true));

    await waitFor(() =>
      expect(screen.getByRole('button', { name: akMT('imInterested') })).toBeEnabled()
    );

    expect(screen.queryByText(detail)).not.toBeInTheDocument();
  });

  it('falls back to a generic message when the refusal says nothing', async () => {
    server.use(
      http.post(buildAPITestURL(StoreReleaseReadinessEndpoints.featureRequest()), () =>
        HttpResponse.json({}, { status: 500 })
      )
    );

    await renderAtRoute(STORE_RELEASE_READINESS);

    await userEvent.click(await screen.findByRole('button', { name: akMT('imInterested') }));

    expect(await screen.findByText(akMT('pleaseTryAgain'))).toBeInTheDocument();
  });
});
