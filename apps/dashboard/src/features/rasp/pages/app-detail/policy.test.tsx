import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';

import { storeSession } from '@irene/api/utils/session';
import { akMT } from '@irene/translations/intl';

import {
  buildRaspLivePolicy,
  buildRaspPolicyActivity,
  buildRaspPolicyResponse,
  buildRaspPolicyVersion,
} from '@tests/factories/rasp-policy';

import { buildRaspAppOverview, buildRaspListedAppRow, buildSession } from '@tests/factories';
import { mockOrganizationFeatures } from '@tests/organization';
import { mockRaspAppPolicy, RASP_APP_POLICY_URLS } from '@tests/rasp/app-policy';
import { mockRaspAppsSection } from '@tests/rasp/apps';
import { mockRaspMe, raspRefusal } from '@tests/rasp/common';
import { renderAtRoute } from '@tests/render';
import { server } from '@tests/server';

const APP_ID = 'com.example.wallet';
const POLICY = `/dashboard/rasp/apps/${APP_ID}/policy`;
const HISTORY = `${POLICY}?view=history`;

const root = buildRaspPolicyResponse({ name: 'Root', response: 'hard_block' });
const frida = buildRaspPolicyResponse({ name: 'Frida', module: 'app_integrity' });
const builtIn = buildRaspPolicyResponse({ name: 'Symbol stripping', response: 'built_in' });
const screens = buildRaspPolicyResponse({ name: 'Emulator', screens: ['PayActivity'] });
const RESPONSES = [root, frida, builtIn, screens];

const button = (name: string) => screen.getByRole('button', { name });
const publish = () => button(akMT('rasp.apps.policyTab.draft.publish'));
const rowOf = (name: string) => screen.getByRole('row', { name: new RegExp(`^${name}`) });

const draftText = (count: number) => akMT('rasp.apps.policyTab.draft.count', { count });

const card = (name: string) => within(screen.getByRole('dialog')).getByRole('radio', { name });

/** Opens a view of the tab and waits until everything on it is read. */
const open = async (path = POLICY) => {
  const rendered = await renderAtRoute(path);

  await screen.findByRole('tab', { name: akMT('rasp.apps.policyTab.views.history') });

  await waitFor(() => {
    expect(screen.queryByText(akMT('rasp.apps.policyTab.loading'))).not.toBeInTheDocument();
    expect(screen.queryByText(akMT('rasp.apps.policyTab.history.loading'))).not.toBeInTheDocument();
  });

  return rendered;
};

/** Changes what a protection does, in its drawer. */
const choose = async (name: string, ...cards: string[]) => {
  await userEvent.click(button(akMT('rasp.apps.policyTab.responses.open', { name })));

  for (const chosen of cards) {
    await userEvent.click(card(chosen));
  }

  await userEvent.click(button(akMT('rasp.apps.policyTab.drawer.done')));
};

const setAll = async (name: string) => {
  await userEvent.click(button(akMT('rasp.apps.policyTab.responses.setAll')));
  await userEvent.click(await screen.findByRole('menuitem', { name }));
};

const MONITOR = akMT('rasp.apps.policyTab.responses.names.monitor');
const SOFT = akMT('rasp.apps.policyTab.responses.names.soft_block');
const HARD = akMT('rasp.apps.policyTab.responses.names.hard_block');
const RESTRICT = akMT('rasp.apps.policyTab.drawer.restrict');

beforeEach(() => {
  storeSession(buildSession());
  mockOrganizationFeatures({ rasp: true });
  mockRaspMe({ scopes: ['policy:read', 'policy:write'] });

  mockRaspAppsSection({
    apps: [buildRaspListedAppRow({ appId: APP_ID })],
    appOverview: buildRaspAppOverview({
      app: { appId: APP_ID, platform: 'android', createdAt: null, path: 'wrapped' },
    }),
  });
});

describe('the top of the Policy tab', () => {
  it('shows the live version, that everybody has it, and who published it', async () => {
    mockRaspAppPolicy({
      policy: buildRaspLivePolicy({ version: 12, publishedBy: 'priya@example.com' }),
    });

    await open();

    expect(
      screen.getByRole('heading', { name: akMT('rasp.apps.policyTab.title', { version: 12 }) })
    ).toBeInTheDocument();

    /* The licence above the tabs reads "Active" as well. */
    expect(
      screen.getByText(akMT('rasp.apps.policyTab.status.active'), { selector: 'span' })
    ).toBeInTheDocument();

    expect(screen.getByText('by priya@example.com')).toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });

  it('says that an app has no policy yet', async () => {
    mockRaspAppPolicy({ responses: RESPONSES });

    await open();

    expect(
      screen.getByRole('heading', { name: akMT('rasp.apps.policyTab.none') })
    ).toBeInTheDocument();

    await setAll(HARD);
    expect(screen.getByText(akMT('rasp.apps.policyTab.draft.reachesAll'))).toBeInTheDocument();
  });

  it('names what waits for approval, and leads to it', async () => {
    mockRaspAppPolicy({
      policy: buildRaspLivePolicy({ version: 4 }),
      waiting: [
        buildRaspPolicyActivity({ version: 5, rolloutPercent: 10 }),
        buildRaspPolicyActivity({ action: 'policy.rollback', version: 5, rollbackFrom: 2 }),
        buildRaspPolicyActivity({ action: 'kill_switch.block' }),
      ],
    });

    await open();

    expect(
      screen.getByText(akMT('rasp.apps.policyTab.waiting.publish', { version: 5, percent: 10 }), {
        exact: false,
      })
    ).toBeInTheDocument();

    expect(
      screen.getByText(akMT('rasp.apps.policyTab.waiting.rollback', { from: 2, version: 5 }), {
        exact: false,
      })
    ).toBeInTheDocument();

    expect(
      screen.getByText(akMT('rasp.approvals.actions.killSwitchBlock'), { exact: false })
    ).toBeInTheDocument();

    expect(
      screen.getAllByRole('link', { name: akMT('rasp.apps.policyTab.waiting.open') })[0]
    ).toHaveAttribute('href', '/dashboard/rasp/approvals');
  });

  it('offers only higher shares during a rollout, and asks for the one chosen', async () => {
    const asked = mockRaspAppPolicy({
      policy: buildRaspLivePolicy({
        version: 37,
        status: 'rolling_out',
        rolloutPercent: 25,
        previousVersion: 36,
      }),
    });

    await open();

    expect(
      screen.getByText(akMT('rasp.apps.policyTab.rollout.rest', { version: 36 }), { exact: false })
    ).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole('combobox', { name: akMT('rasp.apps.policyTab.rollout.to') })
    );

    const options = await screen.findAllByRole('option');

    expect(options.map((option) => option.textContent)).toEqual(
      [50, 75, 100].map((percent) => akMT('rasp.apps.policyTab.rollout.option', { percent }))
    );

    await userEvent.click(options[1] ?? document.body);
    await userEvent.click(button(akMT('rasp.apps.policyTab.rollout.ask')));

    expect(await screen.findByText(akMT('rasp.apps.policyTab.asked'))).toBeInTheDocument();
    expect(asked).toEqual([['rollout', { fromVersion: 37, toPercent: 75 }]]);
  });
});

describe('the responses', () => {
  it('shows what each protection does and where', async () => {
    mockRaspAppPolicy({ policy: buildRaspLivePolicy(), responses: RESPONSES });

    await open();

    expect(rowOf('Root')).toHaveTextContent(HARD);
    expect(rowOf('Root')).toHaveTextContent(akMT('rasp.apps.policyTab.responses.allScreens'));

    expect(rowOf('Emulator')).toHaveTextContent(
      akMT('rasp.apps.policyTab.responses.screens', { count: 1 })
    );

    expect(rowOf('Symbol stripping')).toHaveTextContent(
      akMT('rasp.apps.policyTab.responses.names.built_in')
    );

    expect(within(rowOf('Symbol stripping')).queryByRole('button')).not.toBeInTheDocument();
  });

  it('narrows the protections by their module', async () => {
    mockRaspAppPolicy({ policy: buildRaspLivePolicy(), responses: RESPONSES });

    await open();

    await userEvent.click(
      screen.getByRole('combobox', { name: akMT('rasp.apps.policyTab.responses.module') })
    );

    await userEvent.click(
      await screen.findByRole('option', {
        name: akMT('rasp.apps.policyTab.responses.modules.app_integrity'),
      })
    );

    expect(rowOf('Frida')).toBeInTheDocument();
    expect(screen.queryByRole('row', { name: /^Root/ })).not.toBeInTheDocument();
  });

  it('drafts a change, asks for exactly that, and says that it waits', async () => {
    const asked = mockRaspAppPolicy({
      policy: buildRaspLivePolicy({ version: 12 }),
      responses: RESPONSES,
    });

    await open();
    await choose('Frida', HARD);

    expect(rowOf('Frida')).toHaveTextContent(akMT('rasp.apps.policyTab.responses.edited'));
    expect(screen.getByText(draftText(1))).toBeInTheDocument();
    expect(asked).toEqual([]);

    await userEvent.click(publish());

    expect(await screen.findByText(akMT('rasp.apps.policyTab.asked'))).toBeInTheDocument();

    expect(asked).toEqual([
      ['publish', { fromVersion: 12, changes: { [frida.id]: { response: 'hard_block' } } }],
    ]);

    await waitFor(() => expect(screen.queryByText(draftText(1))).not.toBeInTheDocument());

    expect(
      await screen.findByText(
        akMT('rasp.apps.policyTab.waiting.publish', { version: 13, percent: 10 }),
        { exact: false }
      )
    ).toBeInTheDocument();
  });

  it('restricts only a protection that has screens', async () => {
    const asked = mockRaspAppPolicy({
      policy: buildRaspLivePolicy({ version: 3 }),
      responses: RESPONSES,
    });

    await open();
    await userEvent.click(button(akMT('rasp.apps.policyTab.responses.open', { name: 'Frida' })));

    expect(
      within(screen.getByRole('dialog')).queryByRole('radio', { name: RESTRICT })
    ).not.toBeInTheDocument();

    await userEvent.click(card(SOFT));
    expect(card(RESTRICT)).toBeDisabled();
    await userEvent.click(card(MONITOR));
    await userEvent.click(button(akMT('rasp.apps.policyTab.drawer.done')));

    await choose('Emulator', SOFT, RESTRICT);
    await userEvent.click(publish());
    await waitFor(() => expect(asked).toHaveLength(1));

    expect(asked[0]?.[1]).toEqual({
      fromVersion: 3,
      changes: { [screens.id]: { response: 'soft_block', softBlockAction: 'restrict' } },
    });
  });

  it('sets every protection at once, and forgets it on request', async () => {
    mockRaspAppPolicy({ policy: buildRaspLivePolicy(), responses: RESPONSES });

    await open();
    await setAll(HARD);

    /* Root blocked already, and Symbol stripping has no response. */
    expect(screen.getByText(draftText(2))).toBeInTheDocument();

    await userEvent.click(button(akMT('rasp.apps.policyTab.draft.discard')));

    expect(screen.queryByText(draftText(2))).not.toBeInTheDocument();
    expect(rowOf('Frida')).toHaveTextContent(MONITOR);
  });

  it('keeps the draft while the history is open', async () => {
    mockRaspAppPolicy({ policy: buildRaspLivePolicy(), responses: RESPONSES });

    const { router } = await open();

    await choose('Frida', HARD);

    await userEvent.click(
      screen.getByRole('tab', { name: akMT('rasp.apps.policyTab.views.history') })
    );

    await waitFor(() => expect(router.state.location.search).toEqual({ view: 'history' }));
    expect(screen.getByText(draftText(1))).toBeInTheDocument();
  });

  it('keeps the draft and says why when it is refused', async () => {
    mockRaspAppPolicy({ policy: buildRaspLivePolicy(), responses: RESPONSES });

    server.use(
      http.post(RASP_APP_POLICY_URLS.publish, () =>
        raspRefusal(409, 'stale_candidate', 'the policy changed; read it again')
      )
    );

    await open();
    await choose('Frida', HARD);
    await userEvent.click(publish());

    expect(await screen.findByText(/stale_candidate/)).toBeInTheDocument();
    expect(screen.getByText(draftText(1))).toBeInTheDocument();
  });

  it('publishes nothing during a rollout', async () => {
    mockRaspAppPolicy({
      policy: buildRaspLivePolicy({ status: 'rolling_out', rolloutPercent: 10 }),
      responses: RESPONSES,
    });

    await open();
    await choose('Frida', HARD);

    expect(publish()).toBeDisabled();

    expect(
      screen.getByText(akMT('rasp.apps.policyTab.draft.blocked'), { exact: false })
    ).toBeInTheDocument();
  });

  it('shows everything and offers nothing to someone who may only read', async () => {
    mockRaspMe({ scopes: ['policy:read'] });

    mockRaspAppPolicy({
      policy: buildRaspLivePolicy({ status: 'rolling_out', rolloutPercent: 10 }),
      responses: RESPONSES,
    });

    await open();

    expect(rowOf('Root')).toHaveTextContent(HARD);
    expect(within(rowOf('Root')).queryByRole('button')).not.toBeInTheDocument();

    expect(
      screen.queryByRole('button', { name: akMT('rasp.apps.policyTab.responses.setAll') })
    ).not.toBeInTheDocument();

    expect(
      screen.queryByRole('button', { name: akMT('rasp.apps.policyTab.rollout.ask') })
    ).not.toBeInTheDocument();
  });

  it('says why the protections cannot be read, and keeps the rest', async () => {
    mockRaspAppPolicy({ policy: buildRaspLivePolicy({ version: 8 }) });

    server.use(
      http.get(RASP_APP_POLICY_URLS.responses, () => raspRefusal(403, 'scope_missing', 'no scope'))
    );

    await open();

    expect(await screen.findByText(/scope_missing/)).toBeInTheDocument();

    expect(
      screen.getByRole('heading', { name: akMT('rasp.apps.policyTab.title', { version: 8 }) })
    ).toBeInTheDocument();
  });
});

describe('the history', () => {
  it('says what each version changed', async () => {
    mockRaspAppPolicy({
      policy: buildRaspLivePolicy({ version: 5 }),
      versions: [
        buildRaspPolicyVersion({ version: 5, status: 'active', rollbackFrom: 1 }),
        buildRaspPolicyVersion({ version: 4, rolloutPercent: 50 }),
        buildRaspPolicyVersion({ version: 3, rolloutPercent: 10, changed: ['Root', 'Frida'] }),
        buildRaspPolicyVersion({ version: 2, rolloutPercent: 10 }),
        buildRaspPolicyVersion({ version: 1, isFirst: true, publishedBy: '' }),
      ],
    });

    await open(HISTORY);

    expect(rowOf('v5')).toHaveTextContent(
      akMT('rasp.apps.policyTab.history.rolledBack', { from: 1 })
    );

    expect(rowOf('v4')).toHaveTextContent(
      akMT('rasp.apps.policyTab.history.rolledOut', { percent: 50 })
    );

    expect(rowOf('v3')).toHaveTextContent('Root, Frida');
    expect(rowOf('v2')).toHaveTextContent(akMT('rasp.apps.policyTab.history.otherSettings'));
    expect(rowOf('v1')).toHaveTextContent(akMT('rasp.apps.policyTab.history.first'));
    expect(rowOf('v1')).toHaveTextContent(akMT('rasp.apps.policyTab.unknownPerson'));
  });

  it('asks before it asks to roll back, and offers it only for replaced versions', async () => {
    const asked = mockRaspAppPolicy({
      policy: buildRaspLivePolicy({ version: 5 }),
      versions: [
        buildRaspPolicyVersion({ version: 5, status: 'active' }),
        buildRaspPolicyVersion({ version: 4 }),
      ],
    });

    await open(HISTORY);

    expect(within(rowOf('v5')).queryByRole('button')).not.toBeInTheDocument();
    await userEvent.click(within(rowOf('v4')).getByRole('button'));
    expect(asked).toEqual([]);

    await userEvent.click(
      within(await screen.findByRole('dialog')).getByRole('button', {
        name: akMT('rasp.apps.policyTab.history.rollBack'),
      })
    );

    expect(await screen.findByText(akMT('rasp.apps.policyTab.asked'))).toBeInTheDocument();
    expect(asked).toEqual([['rollback', { version: 4 }]]);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('keeps what was refused, and who refused it', async () => {
    mockRaspAppPolicy({
      policy: buildRaspLivePolicy(),
      activity: [
        buildRaspPolicyActivity({
          version: 7,
          rolloutPercent: 10,
          state: 'refused',
          decidedBy: 'lee@example.com',
        }),
      ],
    });

    await open(HISTORY);

    const asked = screen
      .getByText(akMT('rasp.apps.policyTab.history.asks.publish', { version: 7, percent: 10 }))
      .closest('tr');

    expect(asked).toHaveTextContent(akMT('rasp.apps.policyTab.history.states.refused'));
    expect(asked).toHaveTextContent('lee@example.com');
  });

  it('says that nothing happened yet', async () => {
    mockRaspAppPolicy();

    await open(HISTORY);

    expect(screen.getByText(akMT('rasp.apps.policyTab.history.empty'))).toBeInTheDocument();
    expect(screen.getByText(akMT('rasp.apps.policyTab.history.noActivity'))).toBeInTheDocument();
  });
});
