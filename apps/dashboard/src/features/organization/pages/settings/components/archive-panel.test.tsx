import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import dayjs from 'dayjs';
import { http, HttpResponse } from 'msw';
import { Fragment, type ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { OrganizationEndpoints } from '@irene/api/services/organization/endpoints';
import { organizationStore } from '@irene/api/stores/organization';
import { clearStoredSession, storeSession } from '@irene/api/utils/session';
import { HTTP_STATUS_CODES } from '@irene/constants';
import { akMT } from '@irene/translations/intl';
import { AkToaster } from '@irene/ui/ak-toaster';

import {
  buildOrganization,
  buildOrganizationArchive,
  buildOrganizationMe,
  buildSession,
} from '@tests/factories';

import { renderAtAddress } from '@tests/render';
import { server } from '@tests/server';

import { OrganizationArchivePanel } from './organization-archive';

const SETTINGS_ADDRESS = '/dashboard/organization/settings';

const markerFor = (name: string) => document.querySelector(`[data-test-${name}]`);

const pageOf = (results: unknown[], count = results.length) => ({
  count,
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

const openArchive = async () => {
  const rendered = renderPanel(<OrganizationArchivePanel />);

  await waitFor(() => expect(markerFor('org-archive')).not.toBeNull());

  return rendered;
};

const withArchives = (archives: unknown[], count?: number) =>
  server.use(
    http.get(`*/${OrganizationEndpoints.archives('*')}`, () =>
      HttpResponse.json(pageOf(archives, count))
    )
  );

/** Chooses one of the two kinds of export, which is what reveals the rest. */
const chooseKind = async (user: ReturnType<typeof userEvent.setup>, label: string) => {
  await user.click(markerFor('org-archive-type-select') as HTMLElement);
  await user.click(await screen.findByRole('option', { name: new RegExp(label) }));
};

beforeEach(() => {
  clearStoredSession();
  storeSession(buildSession());

  organizationStore
    .getState()
    .select(buildOrganization({ id: 42 }), buildOrganizationMe({ is_owner: true }));

  withArchives([]);
});

describe('asking for an archive export', () => {
  /* There is nothing to pick a span for until a kind is chosen. */
  it('reveals the span and the control only once a kind is chosen', async () => {
    const user = userEvent.setup();

    await openArchive();

    expect(markerFor('org-archive-export')).toBeNull();

    await chooseKind(user, akMT('comprehensive'));

    await waitFor(() => expect(markerFor('org-archive-export')).not.toBeNull());

    expect(markerFor('org-archive-date-range')).not.toBeNull();
  });

  it('asks for a comprehensive export on the archives path', async () => {
    const user = userEvent.setup();

    let askedPath = '';

    server.use(
      http.post(`*/${OrganizationEndpoints.archives('*')}`, ({ request }) => {
        askedPath = new URL(request.url).pathname;

        return HttpResponse.json(buildOrganizationArchive());
      })
    );

    await openArchive();
    await chooseKind(user, akMT('comprehensive'));

    await user.click(markerFor('org-archive-export') as HTMLElement);

    await waitFor(() => expect(askedPath).toContain('archives'));

    expect(await screen.findByText(akMT('organizationArchiveSuccess'))).toBeInTheDocument();
  });

  /* The latest-scan export has a path of its own. */
  it('asks for a latest-scan export on its own path', async () => {
    const user = userEvent.setup();

    let asked = false;

    server.use(
      http.post(`*/${OrganizationEndpoints.latestScanArchive('*')}`, () => {
        asked = true;

        return HttpResponse.json({});
      })
    );

    await openArchive();
    await chooseKind(user, akMT('latestScan'));

    await user.click(markerFor('org-archive-export') as HTMLElement);

    await waitFor(() => expect(asked).toBe(true));
  });

  it('says so where the export is refused', async () => {
    const user = userEvent.setup();

    server.use(
      http.post(`*/${OrganizationEndpoints.archives('*')}`, () =>
        HttpResponse.json({}, { status: HTTP_STATUS_CODES.INTERNAL_SERVER_ERROR })
      )
    );

    await openArchive();
    await chooseKind(user, akMT('comprehensive'));

    await user.click(markerFor('org-archive-export') as HTMLElement);

    expect(await screen.findByText(akMT('organizationArchiveFailed'))).toBeInTheDocument();
  });
});

describe('what the organization has exported before', () => {
  it('says there is nothing yet where no export has been asked for', async () => {
    withArchives([]);

    await openArchive();

    await waitFor(() => expect(markerFor('org-archive-loading')).toBeNull());

    expect(markerFor('org-archive-table')).toBeNull();
  });

  it('lists the exports and when each was asked for', async () => {
    withArchives([
      buildOrganizationArchive({
        id: 1,
        available_until: dayjs().add(1, 'day').toISOString(),
        progress_percent: 100,
      }),
    ]);

    await openArchive();

    await waitFor(() => expect(markerFor('org-archive-table')).not.toBeNull());

    expect(markerFor('org-archive-created-on')).not.toBeNull();
    expect(markerFor('org-archive-status')).not.toBeNull();
  });

  it('offers the file of an export that is ready', async () => {
    const user = userEvent.setup();
    const openWindow = vi.spyOn(window, 'open').mockImplementation(() => null);

    withArchives([
      buildOrganizationArchive({
        id: 4,
        available_until: dayjs().add(1, 'day').toISOString(),
        progress_percent: 100,
      }),
    ]);

    server.use(
      http.get(`*/${OrganizationEndpoints.archiveDownloadUrl('*', 4)}`, () =>
        HttpResponse.json({ url: 'https://files.example.com/export.zip' })
      )
    );

    await openArchive();

    await waitFor(() => expect(markerFor('org-archive-download')).not.toBeNull());

    await user.click(markerFor('org-archive-download') as HTMLElement);

    await waitFor(() =>
      expect(openWindow).toHaveBeenCalledWith(
        'https://files.example.com/export.zip',
        '_blank',
        'noopener,noreferrer'
      )
    );

    openWindow.mockRestore();
  });

  it('says so where the file cannot be fetched', async () => {
    const user = userEvent.setup();

    withArchives([
      buildOrganizationArchive({
        id: 4,
        available_until: dayjs().add(1, 'day').toISOString(),
        progress_percent: 100,
      }),
    ]);

    server.use(
      http.get(`*/${OrganizationEndpoints.archiveDownloadUrl('*', 4)}`, () =>
        HttpResponse.json({}, { status: HTTP_STATUS_CODES.INTERNAL_SERVER_ERROR })
      )
    );

    await openArchive();

    await waitFor(() => expect(markerFor('org-archive-download')).not.toBeNull());

    await user.click(markerFor('org-archive-download') as HTMLElement);

    expect(await screen.findByText(akMT('organizationArchiveDownloadErrored'))).toBeInTheDocument();
  });

  /* An export still being built offers no file, only how far it has got. */
  it('offers no file while an export is still being built', async () => {
    withArchives([
      buildOrganizationArchive({
        id: 5,
        available_until: dayjs().add(1, 'day').toISOString(),
        progress_percent: 40,
      }),
    ]);

    await openArchive();

    await waitFor(() => expect(markerFor('org-archive-table')).not.toBeNull());

    expect(markerFor('org-archive-download')).toBeNull();
  });
});

describe('the span an export covers', () => {
  /** Opens the picker on a comprehensive export, which is the kind that covers a span. */
  const openPicker = async (user: ReturnType<typeof userEvent.setup>) => {
    await openArchive();

    await chooseKind(user, akMT('comprehensive'));

    await waitFor(() => expect(markerFor('org-archive-date-range')).not.toBeNull());

    await user.click(markerFor('org-archive-date-range') as HTMLElement);

    await waitFor(() => expect(markerFor('ak-date-picker-calendar')).not.toBeNull());
  };

  /** Steps the calendar back by this many months. */
  const stepBack = async (user: ReturnType<typeof userEvent.setup>, months: number) => {
    for (let month = 0; month < months; month += 1) {
      await user.click(markerFor('ak-date-picker-previous') as HTMLElement);
    }
  };

  /** Steps the calendar forward by this many months. */
  const stepForward = async (user: ReturnType<typeof userEvent.setup>, months: number) => {
    for (let month = 0; month < months; month += 1) {
      await user.click(markerFor('ak-date-picker-next') as HTMLElement);
    }
  };

  /** The day cell for a date, as the calendar keys them. */
  const dayCell = (date: dayjs.Dayjs) =>
    document.querySelector(
      `[data-test-ak-date-picker-day="${date.format('YYYY-MM-DD')}"]`
    ) as HTMLElement;

  it('takes a span offered outright and writes it on the trigger', async () => {
    const user = userEvent.setup();

    await openPicker(user);

    await user.click(
      document.querySelector('[data-test-ak-date-picker-quick-select="last7Days"]') as HTMLElement
    );

    await waitFor(() =>
      expect(markerFor('org-archive-date-range')).toHaveTextContent(dayjs().format('DD MMM YYYY'))
    );
  });

  it('exports a past span up to the end of its last day', async () => {
    const user = userEvent.setup();

    let sent: Record<string, string> = {};

    server.use(
      http.post(`*/${OrganizationEndpoints.archives('*')}`, async ({ request }) => {
        sent = (await request.json()) as Record<string, string>;

        return HttpResponse.json(buildOrganizationArchive());
      })
    );

    await openPicker(user);

    await stepBack(user, 1);

    const start = dayjs().subtract(1, 'month').date(10);
    const end = dayjs().subtract(1, 'month').date(20);

    await user.click(dayCell(start));
    await user.click(dayCell(end));

    await user.keyboard('{Escape}');

    await user.click(markerFor('org-archive-export') as HTMLElement);

    await waitFor(() => expect(sent.to_date).toBeDefined());

    expect(dayjs(sent.from_date).format('HH:mm')).toBe('00:00');
    expect(dayjs(sent.to_date).format('HH:mm')).toBe('23:59');
  });

  it('refuses a span longer than the endpoint will export', async () => {
    const user = userEvent.setup();

    await openPicker(user);

    await stepBack(user, 26);

    await user.click(dayCell(dayjs().subtract(26, 'months').date(10)));

    await stepForward(user, 26);

    await user.click(dayCell(dayjs().date(1)));

    expect(
      await screen.findByText(akMT('organizationArchiveDateRangeExceeded'))
    ).toBeInTheDocument();
  });

  it('clears both ends of the span', async () => {
    const user = userEvent.setup();

    await openPicker(user);

    await user.click(
      document.querySelector('[data-test-ak-date-picker-quick-select="last7Days"]') as HTMLElement
    );

    await user.keyboard('{Escape}');

    await user.click(markerFor('org-archive-date-clear') as HTMLElement);

    await waitFor(() =>
      expect(markerFor('org-archive-date-range')).toHaveTextContent(akMT('fromDate'))
    );
  });
});

describe('what the table says about an export', () => {
  it('names Appknox as the one that asked for an export its systems made', async () => {
    withArchives([
      buildOrganizationArchive({
        id: 6,
        generated_via: 1,
        available_until: dayjs().add(1, 'day').toISOString(),
      }),
    ]);

    await openArchive();

    expect(await screen.findByText(akMT('system'))).toBeInTheDocument();
  });

  it('writes no span against a latest-scan export', async () => {
    withArchives([
      buildOrganizationArchive({
        id: 7,
        archive_type: 1,
        available_until: dayjs().add(1, 'day').toISOString(),
      }),
    ]);

    await openArchive();

    await waitFor(() =>
      expect(markerFor('org-archive-report-type')).toHaveTextContent(akMT('latestScan'))
    );

    expect(markerFor('org-archive-report-span')).toBeNull();
  });

  it('marks an export whose file has gone expired', async () => {
    withArchives([
      buildOrganizationArchive({
        id: 8,
        available_until: dayjs().subtract(1, 'day').toISOString(),
      }),
    ]);

    await openArchive();

    await waitFor(() => expect(markerFor('org-archive-status')).toHaveTextContent(akMT('expired')));
  });
});

describe('exports whose span reaches today', () => {
  it('exports only as far as now where the span ends today', async () => {
    const user = userEvent.setup();

    let sent: Record<string, string> = {};

    server.use(
      http.post(`*/${OrganizationEndpoints.archives('*')}`, async ({ request }) => {
        sent = (await request.json()) as Record<string, string>;

        return HttpResponse.json(buildOrganizationArchive());
      })
    );

    await openArchive();

    await chooseKind(user, akMT('comprehensive'));

    await waitFor(() => expect(markerFor('org-archive-date-range')).not.toBeNull());

    await user.click(markerFor('org-archive-date-range') as HTMLElement);

    await user.click(
      document.querySelector('[data-test-ak-date-picker-quick-select="last7Days"]') as HTMLElement
    );

    await user.keyboard('{Escape}');

    await user.click(markerFor('org-archive-export') as HTMLElement);

    await waitFor(() => expect(sent.to_date).toBeDefined());

    expect(dayjs(sent.to_date).isSame(dayjs(), 'day')).toBe(true);
    expect(dayjs(sent.to_date).format('HH:mm')).not.toBe('23:59');
  });

  it('says so where the file has no address behind it', async () => {
    const user = userEvent.setup();

    withArchives([
      buildOrganizationArchive({
        id: 9,
        available_until: dayjs().add(1, 'day').toISOString(),
        progress_percent: 100,
      }),
    ]);

    server.use(
      http.get(`*/${OrganizationEndpoints.archiveDownloadUrl('*', 9)}`, () =>
        HttpResponse.json({ url: '' })
      )
    );

    await openArchive();

    await waitFor(() => expect(markerFor('org-archive-download')).not.toBeNull());

    await user.click(markerFor('org-archive-download') as HTMLElement);

    expect(await screen.findByText(akMT('organizationArchiveDownloadErrored'))).toBeInTheDocument();
  });
});
