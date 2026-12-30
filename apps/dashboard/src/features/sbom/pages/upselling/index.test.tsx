import { faker } from '@faker-js/faker';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { SbomEndpoints } from '@irene/api/services/sbom';
import { HTTP_STATUS_CODES } from '@irene/constants';
import { akMT } from '@irene/translations/intl';
import sbomUpsellingImage from '@irene/ui/images/sbom-upselling.png';
import { akNotify } from '@irene/ui/notify';

import { renderWithProviders } from '@tests/render';
import { mockSbomModule } from '@tests/sbom';
import { element, query } from '@tests/sbom-scan-details';
import { buildAPITestURL, server } from '@tests/server';

import { SbomUpsellingPage } from '.';
import { HOST_SBOM_REQUEST_KEY, SBOM_REQUEST_KEY } from './storage';

const FEATURE_REQUEST = buildAPITestURL(SbomEndpoints.featureRequest());

const interestButton = () => screen.getByRole('button', { name: akMT('imInterested') });

/** The text of every element carrying a `data-test-*` attribute, in the order they are drawn. */
const textsOf = (name: string) =>
  [...document.querySelectorAll(`[data-test-${name}]`)].map((found) => found.textContent);

/** Refuses the request with a status and a body. */
const refuseRequest = (status: number, body: Record<string, string> = {}) => {
  const asked = vi.fn();

  server.use(
    http.post(FEATURE_REQUEST, () => {
      asked();

      return HttpResponse.json(body, { status });
    })
  );

  return asked;
};

/** Leaves the request pending until `answer` is called, then grants it. */
const holdRequest = () => {
  const asked = vi.fn();
  let answer: () => void = () => undefined;

  const answered = new Promise<void>((resolve) => {
    answer = resolve;
  });

  server.use(
    http.post(FEATURE_REQUEST, async () => {
      asked();
      await answered;

      return HttpResponse.json({});
    })
  );

  return { asked, answer: () => answer() };
};

/** The button is back and the request is not remembered, as before it was made. */
const expectNothingRemembered = () => {
  expect(interestButton()).toBeEnabled();
  expect(query('sbom-upselling-success')).toBeNull();
  expect(window.localStorage.getItem(SBOM_REQUEST_KEY)).toBeNull();
  expect(window.localStorage.getItem(HOST_SBOM_REQUEST_KEY)).toBeNull();
};

describe('the SBOM upselling page', () => {
  beforeEach(() => {
    vi.spyOn(akNotify, 'error');
  });

  afterEach(() => vi.restoreAllMocks());

  it('introduces SCA with the SBOM and the AI-BOM features', () => {
    renderWithProviders(<SbomUpsellingPage />);

    /* Decorative, so a screen reader is not read a name for it. */
    expect(document.querySelector('[data-test-sbom-upselling-image]')).toHaveAttribute(
      'src',
      sbomUpsellingImage
    );

    expect(screen.queryByRole('img', { name: /./ })).toBeNull();
    expect(query('sbom-upselling-title')).toHaveTextContent(akMT('sbomModule.introducingSCA'));
    expect(query('sbom-upselling-subtitle')).toHaveTextContent(akMT('sbomModule.scaOverview'));

    expect(textsOf('sbom-upselling-group-title')).toEqual([
      akMT('sbomModule.sbomFeaturesTitle'),
      akMT('sbomModule.aiBomFeaturesTitle'),
    ]);

    expect(textsOf('sbom-upselling-feature')).toEqual([
      akMT('sbomModule.sbomFeatures.oneClickAnalysis'),
      akMT('sbomModule.sbomFeatures.identifyDependencies'),
      akMT('sbomModule.sbomFeatures.uncoverVulnerabilities'),
      akMT('sbomModule.sbomFeatures.componentInsights'),
      akMT('sbomModule.aiBomFeatures.discoverAiComponents'),
      akMT('sbomModule.aiBomFeatures.uncoverAiSecrets'),
      akMT('sbomModule.aiBomFeatures.providerModelInsights'),
      akMT('sbomModule.aiBomFeatures.unifiedVisibility'),
    ]);

    expect(interestButton()).toBeEnabled();
    expect(query('sbom-upselling-success')).toBeNull();
  });

  it('sends the request, remembers it and shows the message in place of the button', async () => {
    const spies = mockSbomModule();

    renderWithProviders(<SbomUpsellingPage />);
    await userEvent.click(interestButton());

    expect(await element('sbom-upselling-success')).toHaveTextContent(
      akMT('sbomModule.sbomContactMessage')
    );

    expect(query('sbom-upselling-thumbs-up')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(spies.featureRequest).toHaveBeenCalledOnce();
    expect(window.localStorage.getItem(SBOM_REQUEST_KEY)).toBe('true');
    expect(window.localStorage.getItem(HOST_SBOM_REQUEST_KEY)).toBe('true');
  });

  it.each([SBOM_REQUEST_KEY, HOST_SBOM_REQUEST_KEY])(
    'shows the message on a later visit when %s is set',
    (key) => {
      window.localStorage.setItem(key, 'true');
      renderWithProviders(<SbomUpsellingPage />);

      expect(query('sbom-upselling-success')).toHaveTextContent(
        akMT('sbomModule.sbomContactMessage')
      );

      expect(screen.queryByRole('button')).not.toBeInTheDocument();
    }
  );

  it('shows the message for the visit in a browser that denies storage', async () => {
    mockSbomModule();

    const deny = () => {
      throw new DOMException('The operation is insecure.', 'SecurityError');
    };

    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(deny);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(deny);

    const onRequested = vi.fn();

    renderWithProviders(<SbomUpsellingPage onRequested={onRequested} />);
    await userEvent.click(interestButton());

    expect(await element('sbom-upselling-success')).toBeInTheDocument();
    expect(onRequested).toHaveBeenCalledOnce();
  });

  it("keeps the button and shows the server's message when the request is refused", async () => {
    const detail = faker.lorem.sentence();
    const onRequested = vi.fn();

    refuseRequest(HTTP_STATUS_CODES.BAD_REQUEST, { detail });
    renderWithProviders(<SbomUpsellingPage onRequested={onRequested} />);
    await userEvent.click(interestButton());

    await waitFor(() => expect(akNotify.error).toHaveBeenCalledExactlyOnceWith(detail));
    await waitFor(expectNothingRemembered);
    expect(onRequested).not.toHaveBeenCalled();
  });

  it('asks to try again when the refusal says nothing', async () => {
    refuseRequest(HTTP_STATUS_CODES.INTERNAL_SERVER_ERROR);
    renderWithProviders(<SbomUpsellingPage />);
    await userEvent.click(interestButton());

    await waitFor(() =>
      expect(akNotify.error).toHaveBeenCalledExactlyOnceWith(akMT('pleaseTryAgain'))
    );

    await waitFor(expectNothingRemembered);
  });

  it('leaves a rate-limited request to the countdown', async () => {
    const asked = refuseRequest(HTTP_STATUS_CODES.TOO_MANY_REQUESTS, {
      detail: faker.lorem.sentence(),
    });

    renderWithProviders(<SbomUpsellingPage />);
    await userEvent.click(interestButton());

    await waitFor(() => expect(asked).toHaveBeenCalled());
    await waitFor(expectNothingRemembered);
    expect(akNotify.error).not.toHaveBeenCalled();
  });

  it('tells its host once, and only after the request succeeds', async () => {
    const onRequested = vi.fn();
    const { answer } = holdRequest();

    renderWithProviders(<SbomUpsellingPage onRequested={onRequested} />);
    await userEvent.click(interestButton());

    await waitFor(() => expect(interestButton()).toHaveAttribute('aria-busy', 'true'));
    expect(onRequested).not.toHaveBeenCalled();

    answer();

    await element('sbom-upselling-success');
    expect(onRequested).toHaveBeenCalledOnce();
  });

  it('sends one request however often the button is pressed while it is pending', async () => {
    const { asked, answer } = holdRequest();

    renderWithProviders(<SbomUpsellingPage />);
    await userEvent.click(interestButton());
    await waitFor(() => expect(interestButton()).toBeDisabled());

    fireEvent.click(interestButton());
    fireEvent.click(interestButton());
    answer();

    await element('sbom-upselling-success');
    expect(asked).toHaveBeenCalledOnce();
  });
});
