import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';

import { OrganizationEndpoints } from '@irene/api/services/organization/endpoints';
import { storeSession } from '@irene/api/utils/session';
import { akMT } from '@irene/translations/intl';

import { setReportChatSource } from '@/features/reports/chat/data-source';
import { apiReportChatSource } from '@/features/reports/chat/data-source/api';
import { createMockReportChatSource } from '@/features/reports/chat/data-source/mock';
import { MOCK_REPORT_TITLE } from '@/features/reports/chat/data-source/mock-fixtures';
import { buildOrganizationMe, buildSession } from '@tests/factories';
import { renderAtRoute } from '@tests/render';
import { mockReporting } from '@tests/reports';
import { server } from '@tests/server';

const GENERATE = '/dashboard/reports/generate';

/** The mock's clock, which a test moves by hand so a turn runs without the wait. */
let clock = 0;

const composer = () =>
  screen.findByRole('textbox', { name: akMT('reportModule.chat.composer.label') });

/** Types a message into the composer and presses a key chord. */
const say = async (text: string, chord = '{Enter}') => {
  await userEvent.type(await composer(), `${text}${chord}`);
};

describe('GeneratePage', () => {
  beforeEach(() => {
    clock = 0;
    setReportChatSource(createMockReportChatSource({ now: () => clock }));
    storeSession(buildSession());
    mockReporting();
  });

  afterAll(() => setReportChatSource(apiReportChatSource));

  it('asks for the message with the example prompts', async () => {
    await renderAtRoute(GENERATE);

    expect(await composer()).toBeEnabled();
    expect(screen.getByText(akMT('reportModule.examples.scan.prompt1'))).toBeInTheDocument();

    expect(
      screen.getByRole('button', { name: akMT('reportModule.chat.composer.send') })
    ).toBeDisabled();
  });

  it('switches the examples by category', async () => {
    await renderAtRoute(GENERATE);
    await composer();

    await userEvent.click(screen.getByRole('combobox', { name: akMT('reportModule.category') }));

    await userEvent.click(
      await screen.findByRole('option', { name: akMT('reportModule.examples.sbom.label') })
    );

    expect(await screen.findByText(akMT('reportModule.examples.sbom.prompt1'))).toBeInTheDocument();
  });

  it('pastes an example into the composer', async () => {
    await renderAtRoute(GENERATE);

    await userEvent.click(await screen.findByText(akMT('reportModule.examples.scan.prompt2')));

    expect(await composer()).toHaveValue(akMT('reportModule.examples.scan.prompt2'));
  });

  it('refuses a message over 400 characters', async () => {
    await renderAtRoute(GENERATE);
    await userEvent.click(await composer());
    await userEvent.paste('x'.repeat(401));

    expect(
      screen.getByRole('button', { name: akMT('reportModule.chat.composer.send') })
    ).toBeDisabled();

    expect(
      screen.getByText(akMT('reportModule.chat.composer.count', { count: 401, max: 400 }))
    ).toBeInTheDocument();
  });

  it('shows the steps while Luna works, then the report card once it has answered', async () => {
    await renderAtRoute(GENERATE);
    await say('Show open findings by severity');

    expect(
      await screen.findByText('Show open findings by severity', {
        selector: '[data-test-user-message] div',
      })
    ).toBeInTheDocument();

    expect(await screen.findByText(akMT('reportModule.chat.thinking'))).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: akMT('reportModule.chat.stop') })).toHaveLength(1);
    expect(document.querySelector('[data-test-assistant-skeleton]')).not.toBeInTheDocument();
    expect(document.querySelector('[data-test-report-pending]')).not.toBeInTheDocument();

    clock += 10_000;

    expect(
      await screen.findByRole(
        'link',
        { name: akMT('reportModule.chat.openReport') },
        { timeout: 4000 }
      )
    ).toBeInTheDocument();

    expect(screen.getByRole('heading', { name: MOCK_REPORT_TITLE, level: 1 })).toBeInTheDocument();

    expect(
      screen.getByRole('button', { name: akMT('reportModule.chat.thoughtFor', { seconds: 6 }) })
    ).toBeInTheDocument();
  }, 10000);

  it('shows a reply-only turn as plain text, with no card, no error, and the composer ready for the next message', async () => {
    await renderAtRoute(GENERATE);
    await say('hello');
    await screen.findByText(akMT('reportModule.chat.thinking'));

    clock += 10_000;

    expect(
      await screen.findByText(/I can build reports from your scan data/, undefined, {
        timeout: 4000,
      })
    ).toBeInTheDocument();

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(document.querySelector('[data-test-report-card]')).not.toBeInTheDocument();

    expect(
      screen.getByRole('textbox', { name: akMT('reportModule.chat.composer.label') })
    ).toBeEnabled();

    await userEvent.type(
      screen.getByRole('textbox', { name: akMT('reportModule.chat.composer.label') }),
      'next'
    );

    expect(
      screen.getByRole('button', { name: akMT('reportModule.chat.composer.send') })
    ).toBeEnabled();
  }, 10000);

  it('queues messages typed while a turn runs, with Enter or Cmd+Enter alike, and each can be removed', async () => {
    await renderAtRoute(GENERATE);
    await say('Show open findings by severity');
    await screen.findByText(akMT('reportModule.chat.thinking'));

    await say('Only Android', '{Enter}');

    expect(
      await screen.findByRole('button', {
        name: akMT('reportModule.chat.queue.sendNow', { text: 'Only Android' }),
      })
    ).toBeInTheDocument();

    await say('Email this every 5 days', '{Control>}{Enter}{/Control}');

    await userEvent.click(
      await screen.findByRole('button', {
        name: akMT('reportModule.chat.queue.remove', { text: 'Email this every 5 days' }),
      })
    );

    await waitFor(() =>
      expect(screen.queryByText('Email this every 5 days')).not.toBeInTheDocument()
    );
  });

  it('keeps the chat mounted through the first message: the same box, still focused, as the address moves to the conversation', async () => {
    const { router } = await renderAtRoute(GENERATE);
    const box = await composer();

    await userEvent.type(box, 'Show open findings by severity{Enter}');

    await waitFor(() =>
      expect(router.state.location.pathname).toMatch(/\/dashboard\/reports\/generate\/.+/)
    );

    expect(await composer()).toBe(box);
    expect(box).toHaveFocus();
    expect(screen.getAllByText('Show open findings by severity').length).toBeGreaterThan(0);
  });

  it('queues the words of a message again from Rerun while a turn runs', async () => {
    await renderAtRoute(GENERATE);
    await say('Show open findings by severity');
    await screen.findByText(akMT('reportModule.chat.thinking'));

    await userEvent.click(
      await screen.findByRole('button', { name: akMT('reportModule.chat.actions.rerun') })
    );

    expect(
      await screen.findByRole('button', {
        name: akMT('reportModule.chat.queue.sendNow', { text: 'Show open findings by severity' }),
      })
    ).toBeInTheDocument();
  });

  it('stops the running turn', async () => {
    await renderAtRoute(GENERATE);
    await say('Show open findings by severity');
    await screen.findByText(akMT('reportModule.chat.thinking'));
    await userEvent.click(screen.getByRole('button', { name: akMT('reportModule.chat.stop') }));

    expect(
      await screen.findByText(akMT('reportModule.chat.stopped'), undefined, { timeout: 4000 })
    ).toBeInTheDocument();
  });

  it('says how to switch AI reporting on while the organization has it off', async () => {
    mockReporting({ reportingSetting: false });

    await renderAtRoute(GENERATE);

    expect(
      await screen.findByText(akMT('reportModule.turnOnSettingsHeaderText'))
    ).toBeInTheDocument();

    expect(
      screen.queryByRole('link', { name: akMT('reportModule.turnOnSettingsButtonLabel') })
    ).not.toBeInTheDocument();
  });

  it('offers an owner the way to switch it on', async () => {
    mockReporting({ reportingSetting: false });

    server.use(
      http.get(`*/${OrganizationEndpoints.me('ORG').replace('ORG', ':id')}`, () =>
        HttpResponse.json(buildOrganizationMe({ is_owner: true }))
      )
    );

    await renderAtRoute(GENERATE);

    expect(
      await screen.findByRole('link', { name: akMT('reportModule.turnOnSettingsButtonLabel') })
    ).toHaveAttribute('href', '/dashboard/organization/settings/ai-powered-features');
  });

  it('says a conversation is not available when it does not exist', async () => {
    await renderAtRoute('/dashboard/reports/generate/nope');

    await waitFor(
      () => expect(screen.getByText(akMT('reportModule.chat.loadFailed'))).toBeInTheDocument(),
      { timeout: 8000 }
    );
  }, 10000);
});
