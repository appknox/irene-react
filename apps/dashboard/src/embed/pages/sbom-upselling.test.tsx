import { faker } from '@faker-js/faker';
import { act, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { clearStoredSession, storeSession } from '@irene/api/utils/session';
import { akMT } from '@irene/translations/intl';

import { mountIreneComponent, type MountedComponent } from '@/embed/mount-component';
import { HOST_SBOM_REQUEST_KEY } from '@/features/sbom/pages/upselling/storage';
import { buildSession } from '@tests/factories';
import { mockOrganizationFeatures } from '@tests/organization';
import { mockSbomModule } from '@tests/sbom';
import { element, query } from '@tests/sbom-scan-details';

const NAME = 'SbomUpselling';

let mounted: MountedComponent | undefined;

/** Mounts the page by its name with the props the host passes, beside the host's placeholder. */
const mountAsHost = async (props?: Record<string, unknown>) => {
  const container = document.createElement('div');
  const onReady = vi.fn();

  document.body.append(container);

  mounted = await act(async () => mountIreneComponent(container, { name: NAME, props, onReady }));

  return { container, onReady };
};

const askForFeature = async () => userEvent.click(await element('sbom-upselling-contact'));

describe('the SBOM upselling as a host mounts it', () => {
  beforeEach(() => {
    storeSession(buildSession());
    mockOrganizationFeatures({ sbom: false });
    mockSbomModule();
  });

  afterEach(async () => {
    mounted?.destroy();
    mounted = undefined;

    /* The host's teardown unmounts the page a tick later. */
    await act(async () => new Promise((resolve) => setTimeout(resolve, 0)));
    document.body.replaceChildren();
    clearStoredSession();
  });

  it('draws the page and reports ready once, leaving the tab to the host', async () => {
    const hostTitle = faker.lorem.words();

    document.title = hostTitle;

    const { container, onReady } = await mountAsHost();
    const page = await element('sbom-upselling-page');

    expect(container).toContainElement(page);
    await waitFor(() => expect(onReady).toHaveBeenCalledOnce());
    expect(document.title).toBe(hostTitle);
  });

  it('calls the callback the host passes once the feature was asked for', async () => {
    const onRequested = vi.fn();

    await mountAsHost({ onRequested });
    await element('sbom-upselling-contact');
    expect(onRequested).not.toHaveBeenCalled();

    await askForFeature();
    await element('sbom-upselling-success');

    expect(onRequested).toHaveBeenCalledExactlyOnceWith();
    expect(window.localStorage.getItem(HOST_SBOM_REQUEST_KEY)).toBe('true');
  });

  it.each([
    ['nothing', undefined],
    ['a text', faker.lorem.word()],
  ])(
    'shows the message where the host passes %s for the callback',
    async (_passed, onRequested) => {
      await mountAsHost({ onRequested });
      await askForFeature();

      expect(await element('sbom-upselling-success')).toHaveTextContent(
        akMT('sbomModule.sbomContactMessage')
      );

      expect(query('sbom-upselling-contact')).toBeNull();
    }
  );
});
