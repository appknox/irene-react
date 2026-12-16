import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import dayjs from 'dayjs';
import { http, HttpResponse } from 'msw';
import { Fragment, type ReactNode } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';

import { OrganizationEndpoints } from '@irene/api/services/organization/endpoints';
import { organizationStore } from '@irene/api/stores/organization';
import { clearStoredSession, storeSession } from '@irene/api/utils/session';
import { HTTP_STATUS_CODES } from '@irene/constants';
import { akMT } from '@irene/translations/intl';
import { AkToaster } from '@irene/ui/ak-toaster';

import {
  buildOrganization,
  buildOrganizationArchive,
  buildOrganizationEmailDomain,
  buildOrganizationMe,
  buildSession,
} from '@tests/factories';

import { renderAtAddress } from '@tests/render';
import { server } from '@tests/server';

import { archiveStatus } from './archive-status';
import { EmailDomainsPanel } from './email-domains';

const SETTINGS_ADDRESS = '/dashboard/organization/settings';

const markerFor = (name: string) => document.querySelector(`[data-test-${name}]`);

/** A page holding the rows it is given. */
const pageOf = (results: unknown[]) => ({
  count: results.length,
  next: null,
  previous: null,
  results,
});

const renderPanel = (panel: ReactNode) =>
  renderAtAddress(
    <Fragment>
      {panel}

      <AkToaster />
    </Fragment>,
    SETTINGS_ADDRESS
  );

/** Opens a panel and waits for the section it draws. */
const openPanel = async (panel: ReactNode, marker: string) => {
  const rendered = renderPanel(panel);

  await waitFor(() => expect(markerFor(marker)).not.toBeNull());

  return rendered;
};

const withDomains = (domains: unknown[]) =>
  server.use(
    http.get(`*/${OrganizationEndpoints.emailDomains('*')}`, () =>
      HttpResponse.json(pageOf(domains))
    )
  );

beforeEach(() => {
  clearStoredSession();
  storeSession(buildSession());

  organizationStore
    .getState()
    .select(buildOrganization({ id: 42 }), buildOrganizationMe({ is_owner: true }));
});

describe('the email domains an invitation may be sent to', () => {
  it('lists the domains the organization restricts itself to', async () => {
    withDomains([buildOrganizationEmailDomain({ id: 1, domain_name: 'example.com' })]);

    await openPanel(<EmailDomainsPanel isEditable />, 'org-email-domains');

    expect(await screen.findByText('example.com')).toBeInTheDocument();
  });

  /* Everyone reads them; only an owner changes them. */
  it('leaves the field and the delete controls out for a member', async () => {
    withDomains([buildOrganizationEmailDomain({ id: 1, domain_name: 'example.com' })]);

    await openPanel(<EmailDomainsPanel isEditable={false} />, 'org-email-domains');

    expect(await screen.findByText('example.com')).toBeInTheDocument();
    expect(markerFor('org-email-domains-input')).toBeNull();
    expect(markerFor('org-email-domains-save')).toBeNull();
  });

  it('holds the control back until a domain has been typed', async () => {
    const user = userEvent.setup();

    withDomains([]);

    await openPanel(<EmailDomainsPanel isEditable />, 'org-email-domains');

    expect(markerFor('org-email-domains-save')).toBeDisabled();

    await user.type(markerFor('org-email-domains-input') as HTMLElement, 'example.com');

    expect(markerFor('org-email-domains-save')).toBeEnabled();
  });

  it('adds the domain that was typed, trimmed', async () => {
    const user = userEvent.setup();

    let sent: Record<string, unknown> | null = null;

    withDomains([]);

    server.use(
      http.post(`*/${OrganizationEndpoints.emailDomains('*')}`, async ({ request }) => {
        sent = (await request.json()) as Record<string, unknown>;

        return HttpResponse.json(buildOrganizationEmailDomain({ domain_name: 'example.com' }));
      })
    );

    await openPanel(<EmailDomainsPanel isEditable />, 'org-email-domains');

    await user.type(markerFor('org-email-domains-input') as HTMLElement, '  example.com  ');
    await user.click(markerFor('org-email-domains-save') as HTMLElement);

    await waitFor(() => expect(sent).toMatchObject({ domain_name: 'example.com' }));
  });

  /* Named by the endpoint where it refuses one, which irene reports in place of the domain. */
  it('reports what the endpoint said where a domain is refused', async () => {
    const user = userEvent.setup();

    withDomains([]);

    server.use(
      http.post(`*/${OrganizationEndpoints.emailDomains('*')}`, () =>
        HttpResponse.json(
          { message: 'That domain is already claimed' },
          { status: HTTP_STATUS_CODES.BAD_REQUEST }
        )
      )
    );

    await openPanel(<EmailDomainsPanel isEditable />, 'org-email-domains');

    await user.type(markerFor('org-email-domains-input') as HTMLElement, 'example.com');
    await user.click(markerFor('org-email-domains-save') as HTMLElement);

    expect(await screen.findByText('That domain is already claimed')).toBeInTheDocument();
  });

  it('removes the domain whose chip is cleared', async () => {
    const user = userEvent.setup();

    let removedId = 0;

    withDomains([buildOrganizationEmailDomain({ id: 7, domain_name: 'example.com' })]);

    server.use(
      http.delete(`*/${OrganizationEndpoints.emailDomain('*', 7)}`, () => {
        removedId = 7;

        return new HttpResponse(null, { status: HTTP_STATUS_CODES.NO_CONTENT });
      })
    );

    await openPanel(<EmailDomainsPanel isEditable />, 'org-email-domains');

    const chip = (await waitFor(() => {
      const found = document.querySelector('[data-test-org-email-domains-chip="7"]');

      expect(found).not.toBeNull();

      return found;
    })) as HTMLElement;

    await user.click(within(chip).getByRole('button'));

    await waitFor(() => expect(removedId).toBe(7));
  });

  it('says so where a domain cannot be removed', async () => {
    const user = userEvent.setup();

    withDomains([buildOrganizationEmailDomain({ id: 7, domain_name: 'example.com' })]);

    server.use(
      http.delete(`*/${OrganizationEndpoints.emailDomain('*', 7)}`, () =>
        HttpResponse.json({}, { status: HTTP_STATUS_CODES.INTERNAL_SERVER_ERROR })
      )
    );

    await openPanel(<EmailDomainsPanel isEditable />, 'org-email-domains');

    const chip = (await waitFor(() => {
      const found = document.querySelector('[data-test-org-email-domains-chip="7"]');

      expect(found).not.toBeNull();

      return found;
    })) as HTMLElement;

    await user.click(within(chip).getByRole('button'));

    expect(await screen.findByText(akMT('problemWhileDeletingDomain'))).toBeInTheDocument();
  });
});

describe('where an archive export stands', () => {
  /* Expiry is read before progress, so an export whose file has gone never reads as ready. */
  it('reads as expired once its file has gone, whatever its progress', () => {
    expect(
      archiveStatus(
        buildOrganizationArchive({
          available_until: dayjs().subtract(1, 'day').toISOString(),
          progress_percent: 100,
        })
      )
    ).toBe('expired');
  });

  it('reads as in progress while the file is still being built', () => {
    expect(
      archiveStatus(
        buildOrganizationArchive({
          available_until: dayjs().add(1, 'day').toISOString(),
          progress_percent: 40,
        })
      )
    ).toBe('inProgress');
  });

  it('reads as available once the file can be fetched', () => {
    expect(
      archiveStatus(
        buildOrganizationArchive({
          available_until: dayjs().add(1, 'day').toISOString(),
          progress_percent: 100,
        })
      )
    ).toBe('available');
  });
});
