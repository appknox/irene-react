import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';

import { storeSession } from '@irene/api/utils/session';
import { akMT } from '@irene/translations/intl';

import {
  buildRaspEvalCase,
  buildRaspEvalCaseDetail,
  buildRaspEvalEvidence,
  buildRaspEvalRun,
  buildRaspEvalRunDetail,
  buildRaspEvalRunsPage,
} from '@tests/factories/rasp-settings';

import { buildSession } from '@tests/factories';
import { mockOrganizationFeatures } from '@tests/organization';
import { mockRaspMe, raspRefusal } from '@tests/rasp/common';
import { mockRaspSettingsSection, RASP_SETTINGS_URLS } from '@tests/rasp/settings';
import { renderAtRoute } from '@tests/render';
import { server } from '@tests/server';

const EVALUATIONS = '/dashboard/rasp/settings/evaluations';

/** Opens Evaluations and waits for the honesty note. */
const openEvaluations = () => renderAtRoute(EVALUATIONS);

/** Opens the run of this id from the list. */
const openRun = async (runId: string) => {
  const card = await waitFor(() => {
    const element = document.querySelector<HTMLElement>(`[data-test-rasp-eval-run="${runId}"]`);

    if (!element) {
      throw new Error('The run is not listed yet.');
    }

    return element;
  });

  await userEvent.click(card);

  return card;
};

describe('RaspEvaluationsPage', () => {
  beforeEach(() => {
    storeSession(buildSession());
    mockOrganizationFeatures({ rasp: true });
    mockRaspMe({ scopes: ['eval:read'] });
  });

  it('says a bench is not prevention, and an unmeasured effect is not zero', async () => {
    mockRaspSettingsSection();

    await openEvaluations();

    expect(await screen.findByText(akMT('rasp.settings.evals.honesty'))).toBeInTheDocument();
    expect(screen.getByText(akMT('rasp.settings.evals.importerNote'))).toBeInTheDocument();
  });

  describe('the runs', () => {
    it('lists each run with its kind, evidence level and summary, and asks for one', async () => {
      const run = buildRaspEvalRun();

      mockRaspSettingsSection({ evalRuns: buildRaspEvalRunsPage([run]) });

      await openEvaluations();

      const card = await screen.findByRole('button', { name: new RegExp(run.externalRunId) });

      expect(card).toHaveTextContent(run.sourceKind);
      expect(card).toHaveTextContent(run.evidenceLevel);
      expect(card).toHaveTextContent(run.summary);
      expect(card).toHaveAttribute('aria-pressed', 'false');

      expect(screen.getByText(akMT('rasp.settings.evals.runs.selectTitle'))).toBeInTheDocument();
    });

    it('says when the ledger holds no run', async () => {
      mockRaspSettingsSection({ evalRuns: buildRaspEvalRunsPage([]) });

      await openEvaluations();

      expect(
        await screen.findByText(akMT('rasp.settings.evals.runs.emptyTitle'))
      ).toBeInTheDocument();
    });

    it('holds a placeholder while the runs are read', async () => {
      mockRaspSettingsSection();
      server.use(http.get(RASP_SETTINGS_URLS.evalRuns, () => delay('infinite')));

      await openEvaluations();

      await waitFor(() =>
        expect(document.querySelector('[data-test-rasp-loading-state]')).toBeInTheDocument()
      );
    });

    it('quotes a refused read', async () => {
      mockRaspSettingsSection();

      server.use(
        http.get(RASP_SETTINGS_URLS.evalRuns, () =>
          raspRefusal(403, 'scope_missing', 'eval:read is required.')
        )
      );

      await openEvaluations();

      expect(await screen.findByText(/scope_missing eval:read is required\./)).toBeInTheDocument();
    });

    it('reads the runs with the filters applied, and drops them on clear', async () => {
      const queries: Record<string, string>[] = [];

      mockRaspSettingsSection();

      server.use(
        http.get(RASP_SETTINGS_URLS.evalRuns, ({ request }) => {
          queries.push(Object.fromEntries(new URL(request.url).searchParams));

          return HttpResponse.json(buildRaspEvalRunsPage());
        })
      );

      await openEvaluations();
      await waitFor(() => expect(queries).toHaveLength(1));

      await userEvent.click(
        screen.getByRole('combobox', { name: akMT('rasp.settings.evals.filters.sourceKind') })
      );

      await userEvent.click(await screen.findByRole('option', { name: 'attacker' }));

      await userEvent.type(
        screen.getByLabelText(akMT('rasp.settings.evals.filters.scenario')),
        'AT-I02'
      );

      await userEvent.click(
        screen.getByRole('button', { name: akMT('rasp.settings.evals.filters.apply') })
      );

      await waitFor(() =>
        expect(queries.at(-1)).toEqual({ source_kind: 'attacker', scenario_id: 'AT-I02' })
      );

      await userEvent.click(
        screen.getByRole('button', { name: akMT('rasp.settings.evals.filters.clear') })
      );

      /* The unfiltered page was read first, so clearing shows it again from the cache. */
      expect(screen.getByLabelText(akMT('rasp.settings.evals.filters.scenario'))).toHaveValue('');

      expect(
        screen.getByRole('combobox', { name: akMT('rasp.settings.evals.filters.sourceKind') })
      ).toHaveTextContent(akMT('rasp.settings.evals.filters.allKinds'));

      expect(queries[0]).toEqual({});
    });

    it('reads the next page from the cursor the last one named', async () => {
      const cursors: (string | null)[] = [];

      mockRaspSettingsSection();

      server.use(
        http.get(RASP_SETTINGS_URLS.evalRuns, ({ request }) => {
          const cursor = new URL(request.url).searchParams.get('cursor');

          cursors.push(cursor);

          return HttpResponse.json(
            buildRaspEvalRunsPage([buildRaspEvalRun()], cursor ? null : 'page-2')
          );
        })
      );

      await openEvaluations();

      await userEvent.click(
        await screen.findByRole('button', { name: akMT('rasp.settings.evals.runs.nextPage') })
      );

      await waitFor(() => expect(cursors).toEqual([null, 'page-2']));

      expect(
        screen.queryByRole('button', { name: akMT('rasp.settings.evals.runs.nextPage') })
      ).not.toBeInTheDocument();
    });
  });

  describe('a run', () => {
    it('shows its record, sources, artefacts and timeline, the clean control first', async () => {
      const run = buildRaspEvalRunDetail({ runAt: null, targetCoreCommit: null });

      const attack = buildRaspEvalCase({
        leg: 'attack',
        runnerVerdict: 'bypassed',
        detections: [],
      });

      const baseline = buildRaspEvalCase({
        leg: 'baseline',
        runnerVerdict: 'clean',
        effectProbeKind: 'ledger',
        businessEffectCount: 3,
      });

      mockRaspSettingsSection({
        evalRuns: buildRaspEvalRunsPage([run]),
        evalRun: run,
        evalCases: [attack, baseline],
      });

      await openEvaluations();

      const card = await openRun(run.id);

      expect(card).toHaveAttribute('aria-pressed', 'true');

      expect(
        await screen.findByRole('heading', { level: 2, name: run.externalRunId })
      ).toBeInTheDocument();

      expect(
        screen.getByText(akMT('rasp.settings.evals.run.noTime', { day: run.runDate }))
      ).toBeInTheDocument();

      expect(screen.getAllByText(akMT('rasp.settings.evals.notNamed')).length).toBeGreaterThan(0);
      expect(screen.getByText(run.sources[0].path, { exact: false })).toBeInTheDocument();
      expect(screen.getByText(run.artifacts[0].sha256 ?? '')).toBeInTheDocument();

      const timeline = document.querySelector<HTMLElement>('[data-test-rasp-eval-timeline]');

      if (!timeline) {
        throw new Error('The timeline is not on screen.');
      }

      const [first, second] = within(timeline).getAllByRole('listitem');

      expect(first).toHaveTextContent(akMT('rasp.settings.evals.leg.baseline'));
      expect(first).toHaveTextContent('3 (probe: ledger)');
      expect(second).toHaveTextContent(akMT('rasp.settings.evals.leg.attack'));
      expect(second).toHaveTextContent(akMT('rasp.settings.evals.run.noDetections'));
      expect(second).toHaveTextContent(akMT('rasp.settings.evals.run.noProbe'));
    });

    it('quotes a refused read of the run', async () => {
      const run = buildRaspEvalRun();

      mockRaspSettingsSection({ evalRuns: buildRaspEvalRunsPage([run]) });

      server.use(http.get(RASP_SETTINGS_URLS.evalRun, () => raspRefusal(404, 'run_not_found')));

      await openEvaluations();
      await openRun(run.id);

      expect(await screen.findByText('404 run_not_found')).toBeInTheDocument();
    });

    it('quotes a refused read of its cases', async () => {
      const run = buildRaspEvalRun();

      mockRaspSettingsSection({ evalRuns: buildRaspEvalRunsPage([run]) });

      server.use(http.get(RASP_SETTINGS_URLS.evalCases, () => raspRefusal(403, 'scope_missing')));

      await openEvaluations();
      await openRun(run.id);

      expect(await screen.findByText('403 scope_missing')).toBeInTheDocument();
    });
  });

  describe('a case', () => {
    it('opens the case chosen, with its reading, facts and why its evidence is held', async () => {
      const run = buildRaspEvalRun();
      const theCase = buildRaspEvalCase({ sourceRowKey: 'AT-I05 attack 1' });

      const detail = buildRaspEvalCaseDetail({
        ...theCase,
        runnerVerdict: 'bypassed',
        attackExecuted: null,
        observedResponse: null,
      });

      const evidence = buildRaspEvalEvidence({ id: detail.evidence[0].id });

      mockRaspSettingsSection({
        evalRuns: buildRaspEvalRunsPage([run]),
        evalCases: [buildRaspEvalCase({ sourceRowKey: 'AT-I02 baseline' }), theCase],
        evalCase: detail,
        evalEvidence: evidence,
      });

      await openEvaluations();
      await openRun(run.id);

      const button = await screen.findByRole('button', { name: 'AT-I05 attack 1' });

      await userEvent.click(button);

      expect(button).toHaveAttribute('aria-pressed', 'true');

      expect(screen.getByRole('button', { name: 'AT-I02 baseline' })).toHaveAttribute(
        'aria-pressed',
        'false'
      );

      expect(
        await screen.findByRole('heading', { level: 2, name: 'AT-I05 attack 1' })
      ).toBeInTheDocument();

      expect(screen.getByText(detail.interpretation.preventionNote)).toBeInTheDocument();
      expect(screen.getByText(akMT('rasp.settings.evals.case.notObserved'))).toBeInTheDocument();

      await waitFor(() =>
        expect(document.querySelector('[data-test-rasp-eval-evidence]')).toHaveTextContent(
          akMT('rasp.settings.evals.evidence.unavailable', {
            bars: `${akMT('rasp.settings.evals.evidence.notRedacted')}, ${akMT('rasp.settings.evals.evidence.declared')}`,
          })
        )
      );
    });

    it('says when the record names no evidence', async () => {
      const run = buildRaspEvalRun();
      const theCase = buildRaspEvalCase();

      mockRaspSettingsSection({
        evalRuns: buildRaspEvalRunsPage([run]),
        evalCases: [theCase],
        evalCase: buildRaspEvalCaseDetail({ ...theCase, evidence: [], sourcePointer: '' }),
      });

      await openEvaluations();
      await openRun(run.id);
      await userEvent.click(await screen.findByRole('button', { name: theCase.sourceRowKey }));

      expect(
        await screen.findByText(akMT('rasp.settings.evals.case.noEvidence'))
      ).toBeInTheDocument();

      expect(screen.getByText(akMT('rasp.settings.evals.case.theRecord'))).toBeInTheDocument();
    });

    it('quotes a refused read of the case', async () => {
      const run = buildRaspEvalRun();
      const theCase = buildRaspEvalCase();

      mockRaspSettingsSection({ evalRuns: buildRaspEvalRunsPage([run]), evalCases: [theCase] });
      server.use(http.get(RASP_SETTINGS_URLS.evalCase, () => raspRefusal(404, 'case_not_found')));

      await openEvaluations();
      await openRun(run.id);
      await userEvent.click(await screen.findByRole('button', { name: theCase.sourceRowKey }));

      expect(await screen.findByText('404 case_not_found')).toBeInTheDocument();
    });
  });
});
