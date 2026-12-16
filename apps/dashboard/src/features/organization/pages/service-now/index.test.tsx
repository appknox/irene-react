import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { Fragment } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';

import { IntegrationEndpoints } from '@irene/api/services/integration/endpoints';
import { organizationStore } from '@irene/api/stores/organization';
import { clearStoredSession, storeSession } from '@irene/api/utils/session';
import { HTTP_STATUS_CODES } from '@irene/constants';
import { akMT } from '@irene/translations/intl';
import { AkToaster } from '@irene/ui/ak-toaster';

import { buildOrganization, buildOrganizationMe, buildSession } from '@tests/factories';
import { renderAtAddress } from '@tests/render';
import { server } from '@tests/server';

import { OrganizationServiceNowPage } from './index';

const SERVICE_NOW_ADDRESS = '/dashboard/organization/settings/integrations/service-now';

const INSTANCE = 'https://acme.service-now.com';

/** What each write to the integration was sent, newest last. */
let sent: Array<Record<string, unknown>> = [];

/** Nothing connected: the endpoint responds as it does for an organization that never set it up. */
const withNothingConnected = () =>
  server.use(
    http.get(
      `*/${IntegrationEndpoints.serviceNow('*')}`,
      () => new HttpResponse(null, { status: HTTP_STATUS_CODES.NOT_FOUND })
    )
  );

const withConnection = (connection: Record<string, unknown>) =>
  server.use(
    http.get(`*/${IntegrationEndpoints.serviceNow('*')}`, () => HttpResponse.json(connection))
  );

const withWritesAccepted = () =>
  server.use(
    http.post(`*/${IntegrationEndpoints.serviceNow('*')}`, async ({ request }) => {
      const body = (await request.json()) as Record<string, unknown>;

      sent.push(body);

      return HttpResponse.json(body);
    })
  );

const withTables = (tables: Array<{ name: string; label: string }>) =>
  server.use(
    http.get(`*/${IntegrationEndpoints.serviceNowTables('*')}`, () => HttpResponse.json({ tables }))
  );

const withColumns = (columns: Array<{ element: string; column_label: string; type: string }>) =>
  server.use(
    http.get(`*/${IntegrationEndpoints.serviceNowColumns('*')}`, () =>
      HttpResponse.json({ columns })
    )
  );

const renderPage = () =>
  renderAtAddress(
    <Fragment>
      <OrganizationServiceNowPage />

      <AkToaster />
    </Fragment>,
    SERVICE_NOW_ADDRESS
  );

/** Fills the first step and saves it, which is what opens the second. */
const completeFirstStep = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.type(
    await screen.findByPlaceholderText(akMT('serviceNow.enterInstanceURL')),
    INSTANCE
  );

  await user.type(screen.getByPlaceholderText(akMT('enterUsername')), 'ali');
  await user.type(screen.getByPlaceholderText(akMT('enterPassword')), 'secret');
  await user.click(screen.getByText(akMT('saveAndProceed')));
};

beforeEach(() => {
  sent = [];

  clearStoredSession();
  storeSession(buildSession());

  organizationStore.getState().select(buildOrganization({ id: 1 }), buildOrganizationMe());
});

describe('the first step', () => {
  it('saves the credentials unfinished, so a table can be chosen next', async () => {
    const user = userEvent.setup();

    withNothingConnected();
    withWritesAccepted();

    renderPage();

    expect(await screen.findByText(akMT('serviceNow.configureStep1'))).toBeInTheDocument();

    await completeFirstStep(user);

    await waitFor(() => expect(sent).toHaveLength(1));

    expect(sent[0]).toMatchObject({
      instance_url: INSTANCE,
      username: 'ali',
      password: 'secret',
      is_complete: false,
    });

    expect(await screen.findByText(akMT('serviceNow.configureStep2'))).toBeInTheDocument();
  });

  it('opens on the credentials a run left behind, so only the password is asked again', async () => {
    withConnection({
      id: 1,
      instance_url: INSTANCE,
      username: 'ali',
      table_name: '',
      is_complete: false,
      auto_push: false,
      custom_table_name: '',
      created_on: '2026-01-01T00:00:00Z',
      updated_on: '2026-01-01T00:00:00Z',
    });

    renderPage();

    expect(await screen.findByDisplayValue(INSTANCE)).toBeInTheDocument();
    expect(screen.getByDisplayValue('ali')).toBeInTheDocument();
    expect(screen.getByPlaceholderText(akMT('enterPassword'))).toHaveValue('');
  });

  it('says what the endpoint refused, and stays on the step', async () => {
    const user = userEvent.setup();

    withNothingConnected();

    server.use(
      http.post(`*/${IntegrationEndpoints.serviceNow('*')}`, () =>
        HttpResponse.json(
          { instance_url: ['Unreachable instance'] },
          { status: HTTP_STATUS_CODES.BAD_REQUEST }
        )
      )
    );

    renderPage();

    await completeFirstStep(user);

    expect(await screen.findByText(/Unreachable instance/)).toBeInTheDocument();
    expect(screen.getByText(akMT('serviceNow.configureStep1'))).toBeInTheDocument();
  });
});

describe('the second step', () => {
  it('sends a standard table on its own, with no mapping', async () => {
    const user = userEvent.setup();

    withNothingConnected();
    withWritesAccepted();

    renderPage();

    await completeFirstStep(user);

    await screen.findByText(akMT('serviceNow.configureStep2'));

    await user.click(document.querySelector('[data-test-service-now-table]') as HTMLElement);
    await user.click(await screen.findByText('sn_vul_vulnerable_item'));
    await user.click(screen.getByText(akMT('integrate')));

    await waitFor(() => expect(sent).toHaveLength(2));

    expect(sent[1]).toMatchObject({
      table_name: '2',
      is_complete: true,
      custom_table_name: '',
      custom_field_mapping: {},
    });
  });

  it('withholds the integrate control until a custom table has a mapping', async () => {
    const user = userEvent.setup();

    withNothingConnected();
    withWritesAccepted();
    withTables([{ name: 'u_security_finding', label: 'Security Finding' }]);

    withColumns([
      { element: 'short_description', column_label: 'Short description', type: 'string' },
    ]);

    renderPage();

    await completeFirstStep(user);

    await screen.findByText(akMT('serviceNow.configureStep2'));

    await user.click(document.querySelector('[data-test-service-now-table]') as HTMLElement);
    await user.click(await screen.findByText(akMT('serviceNow.customTable')));

    expect(screen.getByText(akMT('integrate')).closest('button')).toBeDisabled();

    await user.type(
      screen.getByPlaceholderText(akMT('serviceNow.searchCustomTablePlaceholder')),
      'security'
    );

    await user.click(await screen.findByText('Security Finding'));

    /* Named but unmapped: irene asks for at least one column before it will connect. */
    expect(await screen.findByText(akMT('serviceNow.columnMapping'))).toBeInTheDocument();
    expect(screen.getByText(akMT('integrate')).closest('button')).toBeDisabled();
  });

  /*
    The panel the field sits in scrolls, so a list drawn inside it is clipped.
    It is portalled out, which in a document means it is no descendant of the panel.
  */
  it('draws the suggestions clear of the panel that scrolls', async () => {
    const user = userEvent.setup();

    withNothingConnected();
    withWritesAccepted();
    withTables([{ name: 'u_security_finding', label: 'Security Finding' }]);

    renderPage();

    await completeFirstStep(user);

    await screen.findByText(akMT('serviceNow.configureStep2'));

    await user.click(document.querySelector('[data-test-service-now-table]') as HTMLElement);
    await user.click(await screen.findByText(akMT('serviceNow.customTable')));

    await user.type(
      screen.getByPlaceholderText(akMT('serviceNow.searchCustomTablePlaceholder')),
      'security'
    );

    await screen.findByText('Security Finding');

    const panel = document.querySelector('[data-test-service-now]');
    const suggestions = document.querySelector('[data-test-service-now-table-suggestions]');

    expect(suggestions).not.toBeNull();
    expect(panel?.contains(suggestions as Node)).toBe(false);
  });

  it('says so in the dropdown when the instance matches nothing', async () => {
    const user = userEvent.setup();

    withNothingConnected();
    withWritesAccepted();
    withTables([]);

    renderPage();

    await completeFirstStep(user);

    await screen.findByText(akMT('serviceNow.configureStep2'));

    await user.click(document.querySelector('[data-test-service-now-table]') as HTMLElement);
    await user.click(await screen.findByText(akMT('serviceNow.customTable')));

    await user.type(
      screen.getByPlaceholderText(akMT('serviceNow.searchCustomTablePlaceholder')),
      'nothing'
    );

    expect(await screen.findByText(akMT('noMatchingItems'))).toBeInTheDocument();
  });

  /* The instance is the customer's, so what it refused with is shown rather than swallowed. */
  it('opens the dropdown on focus, with nothing searched for yet', async () => {
    const user = userEvent.setup();

    withNothingConnected();
    withWritesAccepted();

    renderPage();

    await completeFirstStep(user);

    await screen.findByText(akMT('serviceNow.configureStep2'));

    await user.click(document.querySelector('[data-test-service-now-table]') as HTMLElement);
    await user.click(await screen.findByText(akMT('serviceNow.customTable')));

    await user.click(screen.getByPlaceholderText(akMT('serviceNow.searchCustomTablePlaceholder')));

    expect(await screen.findByText(akMT('noMatchingItems'))).toBeInTheDocument();
  });

  it('shows in the dropdown what the instance refused the search with', async () => {
    const user = userEvent.setup();

    withNothingConnected();
    withWritesAccepted();

    server.use(
      http.get(`*/${IntegrationEndpoints.serviceNowTables('*')}`, () =>
        HttpResponse.json(
          { detail: 'Instance unreachable' },
          { status: HTTP_STATUS_CODES.BAD_REQUEST }
        )
      )
    );

    renderPage();

    await completeFirstStep(user);

    await screen.findByText(akMT('serviceNow.configureStep2'));

    await user.click(document.querySelector('[data-test-service-now-table]') as HTMLElement);
    await user.click(await screen.findByText(akMT('serviceNow.customTable')));

    await user.type(
      screen.getByPlaceholderText(akMT('serviceNow.searchCustomTablePlaceholder')),
      'acme'
    );

    expect(await screen.findByText(/Instance unreachable/)).toBeInTheDocument();
  });

  it('returns to the empty state when the search is cleared after a failure', async () => {
    const user = userEvent.setup();

    withNothingConnected();
    withWritesAccepted();

    server.use(
      http.get(`*/${IntegrationEndpoints.serviceNowTables('*')}`, () =>
        HttpResponse.json(
          { detail: 'Instance unreachable' },
          { status: HTTP_STATUS_CODES.BAD_REQUEST }
        )
      )
    );

    renderPage();

    await completeFirstStep(user);

    await screen.findByText(akMT('serviceNow.configureStep2'));

    await user.click(document.querySelector('[data-test-service-now-table]') as HTMLElement);
    await user.click(await screen.findByText(akMT('serviceNow.customTable')));

    const field = screen.getByPlaceholderText(akMT('serviceNow.searchCustomTablePlaceholder'));

    await user.type(field, 'acme');

    await screen.findByText(/Instance unreachable/);

    /* A keystroke makes the response stale: the dropdown says it is searching, not what failed. */
    await user.type(field, '{backspace}');

    expect(screen.queryByText(/Instance unreachable/)).not.toBeInTheDocument();
    expect(screen.getByText(akMT('loading'))).toBeInTheDocument();

    await user.clear(field);

    await waitFor(() => {
      expect(screen.getByText(akMT('noMatchingItems'))).toBeInTheDocument();
    });

    expect(screen.queryByText(/Instance unreachable/)).not.toBeInTheDocument();
  });

  /*
    One request per search. It runs against the customer's own instance on every
    keystroke, so retrying would treble the load and delay the error.
  */
  it('asks the instance once, and does not try a failed search again', async () => {
    const user = userEvent.setup();

    let searches = 0;

    withNothingConnected();
    withWritesAccepted();

    server.use(
      http.get(`*/${IntegrationEndpoints.serviceNowTables('*')}`, () => {
        searches += 1;

        return new HttpResponse(null, { status: HTTP_STATUS_CODES.INTERNAL_SERVER_ERROR });
      })
    );

    renderPage();

    await completeFirstStep(user);

    await screen.findByText(akMT('serviceNow.configureStep2'));

    await user.click(document.querySelector('[data-test-service-now-table]') as HTMLElement);
    await user.click(await screen.findByText(akMT('serviceNow.customTable')));

    await user.type(
      screen.getByPlaceholderText(akMT('serviceNow.searchCustomTablePlaceholder')),
      'x'
    );

    await waitFor(() => expect(searches).toBe(1));

    /* Long enough for a retry to have been sent, had one been scheduled. */
    await new Promise((resolve) => setTimeout(resolve, 200));

    expect(searches).toBe(1);
  });

  it('sends a custom table keyed by its column, not by the Appknox field', async () => {
    const user = userEvent.setup();

    withNothingConnected();
    withWritesAccepted();
    withTables([{ name: 'u_security_finding', label: 'Security Finding' }]);

    withColumns([
      { element: 'short_description', column_label: 'Short description', type: 'string' },
    ]);

    renderPage();

    await completeFirstStep(user);

    await screen.findByText(akMT('serviceNow.configureStep2'));

    await user.click(document.querySelector('[data-test-service-now-table]') as HTMLElement);
    await user.click(await screen.findByText(akMT('serviceNow.customTable')));

    await user.type(
      screen.getByPlaceholderText(akMT('serviceNow.searchCustomTablePlaceholder')),
      'security'
    );

    await user.click(await screen.findByText('Security Finding'));
    await screen.findByText(akMT('serviceNow.columnMapping'));

    const rows = document.querySelectorAll('[data-test-service-now-mapping-row]');

    await user.click(
      rows[0]?.querySelector('[data-test-service-now-mapping-column]') as HTMLElement
    );

    await user.click(await screen.findByText('Short description (short_description)'));
    await user.click(screen.getByText(akMT('integrate')));

    await waitFor(() => expect(sent).toHaveLength(2));

    expect(sent[1]).toMatchObject({
      table_name: '3',
      custom_table_name: 'u_security_finding',
      custom_field_mapping: { short_description: 'vulnerability_name' },
      is_complete: true,
    });
  });
});

describe('a finished connection', () => {
  const CONNECTED = {
    id: 1,
    instance_url: INSTANCE,
    username: 'ali',
    table_name: '3',
    is_complete: true,
    auto_push: true,
    custom_table_name: 'u_security_finding',
    created_on: '2026-01-01T00:00:00Z',
    updated_on: '2026-01-01T00:00:00Z',
  };

  it('shows the instance and its table rather than the form', async () => {
    withConnection(CONNECTED);

    renderPage();

    expect(await screen.findByText(INSTANCE)).toBeInTheDocument();
    expect(screen.getByText('u_security_finding')).toBeInTheDocument();
    expect(screen.getByText(akMT('disconnect'))).toBeInTheDocument();

    expect(
      screen.queryByPlaceholderText(akMT('serviceNow.enterInstanceURL'))
    ).not.toBeInTheDocument();
  });

  it('names a standard table, which the endpoint returns as a number', async () => {
    withConnection({ ...CONNECTED, table_name: 1, custom_table_name: '' });

    renderPage();

    expect(await screen.findByText('sn_vul_app_vulnerable_item')).toBeInTheDocument();
  });

  it('asks before it disconnects, then says the authorization is going', async () => {
    const user = userEvent.setup();

    withConnection(CONNECTED);

    server.use(
      http.delete(
        `*/${IntegrationEndpoints.serviceNow('*')}`,
        () => new HttpResponse(null, { status: HTTP_STATUS_CODES.NO_CONTENT })
      )
    );

    renderPage();

    await user.click(await screen.findByText(akMT('disconnect')));

    expect(await screen.findByText(akMT('confirmBox.revokeServiceNow'))).toBeInTheDocument();

    await user.click(screen.getByText(akMT('yesDisconnect')));

    expect(await screen.findByText(akMT('serviceNow.willBeRevoked'))).toBeInTheDocument();
  });

  it('steps back to the credentials from the table step', async () => {
    const user = userEvent.setup();

    withNothingConnected();
    withWritesAccepted();

    renderPage();

    expect(await screen.findByText(akMT('serviceNow.configureStep1'))).toBeInTheDocument();

    await completeFirstStep(user);

    expect(await screen.findByText(akMT('serviceNow.configureStep2'))).toBeInTheDocument();

    await user.click(document.querySelector('[data-test-service-now-back]') as HTMLElement);

    expect(await screen.findByText(akMT('serviceNow.configureStep1'))).toBeInTheDocument();
  });

  /* The endpoint said nothing about why, so the general apology stands in. */
  it('stands in a reason where the refusal carries none', async () => {
    const user = userEvent.setup();

    withNothingConnected();

    server.use(http.post(`*/${IntegrationEndpoints.serviceNow('*')}`, () => HttpResponse.error()));

    renderPage();

    expect(await screen.findByText(akMT('serviceNow.configureStep1'))).toBeInTheDocument();

    await completeFirstStep(user);

    expect(await screen.findByText(akMT('pleaseTryAgain'))).toBeInTheDocument();
  });
});
