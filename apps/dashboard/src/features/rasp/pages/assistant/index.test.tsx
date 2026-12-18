import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';

import { RaspEndpoints } from '@irene/api/services/rasp';
import { storeSession } from '@irene/api/utils/session';
import { akMT } from '@irene/translations/intl';

import { buildSession } from '@tests/factories';
import { buildRaspAssistantAnswer } from '@tests/factories/rasp-assistant';
import { mockOrganizationFeatures } from '@tests/organization';
import { mockRaspAssistant, RASP_ASSISTANT_URLS } from '@tests/rasp/assistant';
import { mockRaspMe, raspRefusal, raspUrl } from '@tests/rasp/common';
import { renderAtRoute } from '@tests/render';
import { server } from '@tests/server';

const ASSISTANT = '/dashboard/rasp/assistant';

const RASP_ME_URL = raspUrl(RaspEndpoints.me('*'));

/** A member who reads both production events and the imported evals. */
const READER = ['events:read', 'eval:read'];

const suggestion = (intent: 'detection_trend' | 'threat_family_mix' | 'eval_evidence_mix') =>
  screen.findByRole('button', { name: akMT(`rasp.assistant.suggestions.${intent}`) });

/** Opens the assistant and waits for the conversation to be offered. */
const openAssistant = async () => {
  const rendered = await renderAtRoute(ASSISTANT);

  await screen.findByRole('heading', { level: 2, name: akMT('rasp.assistant.panelTitle') });

  return rendered;
};

describe('RaspAssistantPage', () => {
  beforeEach(() => {
    storeSession(buildSession());
    mockOrganizationFeatures({ rasp: true });
  });

  describe('the header', () => {
    it('names the assistant, marks it in the AI colour and shows no freshness', async () => {
      mockRaspMe({ scopes: READER });

      await openAssistant();

      expect(
        screen.getByRole('heading', { level: 1, name: akMT('rasp.assistant.title') })
      ).toBeInTheDocument();

      expect(screen.getByText(akMT('rasp.assistant.subtitle'))).toBeInTheDocument();

      expect(document.querySelector('[data-test-rasp-assistant-chip]')).toHaveTextContent(
        akMT('rasp.assistant.chip')
      );

      expect(screen.queryByText(akMT('rasp.common.live'))).not.toBeInTheDocument();
    });

    it('leads back to the apps', async () => {
      mockRaspMe({ scopes: READER });

      const { router } = await openAssistant();

      await userEvent.click(screen.getByRole('link', { name: akMT('rasp.assistant.backToApps') }));

      await waitFor(() => expect(router.state.location.pathname).toBe('/dashboard/rasp/apps'));
    });
  });

  describe('who may ask', () => {
    it('tells a member whose role reads neither events nor evals that it cannot', async () => {
      mockRaspMe({ scopes: ['apps:read'] });

      await renderAtRoute(ASSISTANT);

      expect(await screen.findByText(akMT('rasp.assistant.noScope'))).toBeInTheDocument();
      expect(screen.queryByLabelText(akMT('rasp.assistant.promptLabel'))).not.toBeInTheDocument();
    });

    it('offers only the questions the role can read', async () => {
      mockRaspMe({ scopes: ['events:read'] });

      await openAssistant();

      expect(await suggestion('detection_trend')).toBeInTheDocument();
      expect(await suggestion('threat_family_mix')).toBeInTheDocument();

      expect(
        screen.queryByRole('button', { name: akMT('rasp.assistant.suggestions.eval_evidence_mix') })
      ).not.toBeInTheDocument();
    });

    it('meets a typed question the role cannot read with a sentence, and never sends it', async () => {
      mockRaspMe({ scopes: ['events:read'] });

      const { questions } = mockRaspAssistant();

      await openAssistant();

      await userEvent.type(
        screen.getByLabelText(akMT('rasp.assistant.promptLabel')),
        'What evidence do the evals hold?{Enter}'
      );

      expect(await screen.findByText(akMT('rasp.assistant.roleCannot'))).toBeInTheDocument();
      expect(questions).toHaveLength(0);
    });

    it('waits on the member before offering anything, and quotes a refusal of it', async () => {
      server.use(http.get(RASP_ME_URL, () => raspRefusal(403, 'tenant_unknown')));

      await renderAtRoute(ASSISTANT);

      expect(await screen.findByText('403 tenant_unknown')).toBeInTheDocument();
      expect(screen.queryByLabelText(akMT('rasp.assistant.promptLabel'))).not.toBeInTheDocument();
    });

    it('stands a placeholder in while the member is read', async () => {
      server.use(http.get(RASP_ME_URL, () => delay('infinite')));

      await renderAtRoute(ASSISTANT);

      expect(await screen.findAllByRole('status')).not.toHaveLength(0);
    });
  });

  describe('asking', () => {
    beforeEach(() => {
      mockRaspMe({ scopes: READER });
    });

    it('asks a suggested question in English and shows the answer with its source', async () => {
      const { questions, answers } = mockRaspAssistant();

      await openAssistant();
      await userEvent.click(await suggestion('threat_family_mix'));

      const card = await screen.findByRole('region', { name: akMT('rasp.assistant.answer.label') });
      const answer = answers.get('threat_family_mix');

      if (!answer?.chart) {
        throw new Error('The answer was not recorded.');
      }

      expect(questions[0].url).toContain('/assistant/production/ask');

      expect(questions[0].body).toEqual({
        intent: 'threat_family_mix',
        windowPreset: 'last_24_complete_hours',
        locale: 'en',
      });

      expect(within(card).getByRole('heading', { name: answer.headline })).toBeInTheDocument();
      expect(within(card).getByText(answer.limitations[0])).toBeInTheDocument();

      expect(
        within(card).getByText(
          `${answer.facts[0].value?.toLocaleString('en-US')} ${answer.facts[0].unit}`
        )
      ).toBeInTheDocument();

      const table = within(card).getByRole('table', {
        name: akMT('rasp.assistant.answer.exactValues', { title: answer.chart.title }),
      });

      expect(within(table).getAllByRole('row')).toHaveLength(answer.tableRows.length + 1);

      expect(
        within(table).getByRole('columnheader', {
          name: akMT('rasp.assistant.answer.columns.family'),
        })
      ).toBeInTheDocument();

      expect(document.querySelector('[data-test-rasp-assistant-source]')).toHaveTextContent(
        akMT('rasp.assistant.answer.sourceLine', {
          table: answer.sources[0].table,
          version: answer.metricVersion,
          through: answer.sources[0].completeThrough ?? '',
        })
      );
    });

    it('reads a typed eval question as the eval question, over the evals', async () => {
      const { questions } = mockRaspAssistant();

      await openAssistant();

      await userEvent.type(
        screen.getByLabelText(akMT('rasp.assistant.promptLabel')),
        'What evidence do the evals hold?'
      );

      await userEvent.click(screen.getByRole('button', { name: akMT('rasp.assistant.ask') }));

      await screen.findByRole('region', { name: akMT('rasp.assistant.answer.label') });

      expect(questions[0].url).toContain('/assistant/evals/ask');

      expect(questions[0].body).toEqual({
        intent: 'eval_evidence_mix',
        windowPreset: 'last_30_complete_days',
        locale: 'en',
      });

      expect(
        screen.getByRole('columnheader', { name: akMT('rasp.assistant.answer.columns.evidence') })
      ).toBeInTheDocument();
    });

    it('sets a trend beside the previous 24 hours', async () => {
      mockRaspAssistant();

      await openAssistant();
      await userEvent.click(await suggestion('detection_trend'));

      expect(
        await screen.findByRole('columnheader', {
          name: akMT('rasp.assistant.answer.columns.prior'),
        })
      ).toBeInTheDocument();

      expect(
        screen.getByRole('columnheader', { name: akMT('rasp.assistant.answer.columns.hour') })
      ).toBeInTheDocument();
    });

    it('meets a question outside the three with a sentence, and never sends it', async () => {
      const { questions } = mockRaspAssistant();

      await openAssistant();

      await userEvent.type(
        screen.getByLabelText(akMT('rasp.assistant.promptLabel')),
        'Show me the card payments made on that device{Enter}'
      );

      expect(await screen.findByText(akMT('rasp.assistant.outOfScope'))).toBeInTheDocument();
      expect(screen.getByText('Show me the card payments made on that device')).toBeInTheDocument();
      expect(questions).toHaveLength(0);
    });

    it('says an answer could not be read, and quotes why', async () => {
      server.use(
        http.post(RASP_ASSISTANT_URLS.production, () =>
          raspRefusal(503, 'assistant_unavailable', 'The aggregates are rebuilding.')
        )
      );

      await openAssistant();
      await userEvent.click(await suggestion('detection_trend'));

      expect(await screen.findByText(akMT('rasp.assistant.failed'))).toBeInTheDocument();

      expect(
        screen.getByText('assistant_unavailable — The aggregates are rebuilding.')
      ).toBeInTheDocument();
    });

    it('refuses an answer whose table and chart disagree rather than show it', async () => {
      const answer = buildRaspAssistantAnswer('threat_family_mix');

      server.use(
        http.post(RASP_ASSISTANT_URLS.production, () =>
          HttpResponse.json({ ...answer, tableRows: answer.tableRows.slice(1) })
        )
      );

      await openAssistant();
      await userEvent.click(await suggestion('threat_family_mix'));

      expect(await screen.findByText(akMT('rasp.assistant.failed'))).toBeInTheDocument();

      expect(
        screen.queryByRole('region', { name: akMT('rasp.assistant.answer.label') })
      ).not.toBeInTheDocument();
    });

    it('says why an empty or suppressed answer has no breakdown', async () => {
      server.use(
        http.post(RASP_ASSISTANT_URLS.production, () =>
          HttpResponse.json(
            buildRaspAssistantAnswer('threat_family_mix', {
              state: 'suppressed',
              chart: null,
              tableRows: [],
              facts: [],
              window: null,
              asOf: null,
            })
          )
        )
      );

      await openAssistant();
      await userEvent.click(await suggestion('threat_family_mix'));

      expect(await screen.findByText(akMT('rasp.assistant.answer.suppressed'))).toBeInTheDocument();

      expect(
        screen.getByText(
          akMT('rasp.assistant.answer.refreshed', {
            asOf: akMT('rasp.assistant.answer.notAvailable'),
          })
        )
      ).toBeInTheDocument();
    });

    it('keeps an answer that arrives after a new chat out of it', async () => {
      let release: () => void = () => undefined;
      let answered = false;

      const held = new Promise<void>((resolve) => {
        release = resolve;
      });

      server.use(
        http.post(RASP_ASSISTANT_URLS.production, async () => {
          await held;
          answered = true;

          return HttpResponse.json(buildRaspAssistantAnswer('threat_family_mix'));
        })
      );

      await openAssistant();
      await userEvent.click(await suggestion('threat_family_mix'));
      await screen.findByText(akMT('rasp.assistant.reading'));

      await userEvent.click(screen.getByRole('button', { name: akMT('rasp.assistant.newChat') }));
      release();

      await waitFor(() => expect(answered).toBe(true));
      await new Promise((resolve) => setTimeout(resolve, 50));

      expect(
        screen.queryByRole('region', { name: akMT('rasp.assistant.answer.label') })
      ).not.toBeInTheDocument();

      expect(screen.getByText(akMT('rasp.assistant.welcomeTitle'))).toBeInTheDocument();
    });

    it('reads one question at a time, and a new chat drops the one still read', async () => {
      server.use(http.post(RASP_ASSISTANT_URLS.production, () => delay('infinite')));

      await openAssistant();
      await userEvent.click(await suggestion('detection_trend'));

      expect(await screen.findByText(akMT('rasp.assistant.reading'))).toBeInTheDocument();
      expect(await suggestion('threat_family_mix')).toBeDisabled();

      await userEvent.click(screen.getByRole('button', { name: akMT('rasp.assistant.newChat') }));

      expect(screen.getByText(akMT('rasp.assistant.welcomeTitle'))).toBeInTheDocument();
      expect(screen.queryByText(akMT('rasp.assistant.reading'))).not.toBeInTheDocument();
      expect(await suggestion('threat_family_mix')).toBeEnabled();
    });
  });
});
