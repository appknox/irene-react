import { http, HttpResponse } from 'msw';

import {
  RaspEndpoints,
  type ApiRaspReportPeriod,
  type ApiRaspReportRow,
} from '@irene/api/services/rasp';

import { buildRaspReport, buildRaspReportPeriod } from '@tests/factories/rasp-reports';
import { raspRefusal, raspUrl } from '@tests/rasp/common';
import { server } from '@tests/server';

/** The URL patterns of every endpoint the reports call, for a test that overrides one. */
export const RASP_REPORTS_URLS = {
  reports: raspUrl(RaspEndpoints.reports('*')),
  report: raspUrl(RaspEndpoints.report('*', '*')),
  pause: raspUrl(RaspEndpoints.reportAction('*', '*', 'pause')),
  resume: raspUrl(RaspEndpoints.reportAction('*', '*', 'resume')),
  restore: raspUrl(RaspEndpoints.reportAction('*', '*', 'restore')),
  period: raspUrl(RaspEndpoints.reportPeriod('*', '*')),
  download: raspUrl(RaspEndpoints.reportDownload('*', '*')),
};

/** A change the page asked for. */
interface RaspReportWrite {
  method: string;
  path: string;
  body: unknown;
}

/**
 * Answers every call about reports for the current test, and keeps what the
 * page changes, so that a read after a change shows it.
 *
 * @param scenario.reports - The reports there are at first.
 * @param scenario.period - What every report says.
 * @returns The reports as they stand, the period, and the changes asked for.
 */
export function mockRaspReports({
  reports = [buildRaspReport()],
  period = buildRaspReportPeriod(),
}: { reports?: ApiRaspReportRow[]; period?: ApiRaspReportPeriod } = {}) {
  const held = new Map(reports.map((report) => [report.id, report]));
  const deleted = new Map<string, ApiRaspReportRow>();
  const writes: RaspReportWrite[] = [];

  /** The report the address names: `reports/<id>` and whatever follows. */
  const idIn = (request: Request) =>
    /reports\/([^/]+)/.exec(new URL(request.url).pathname)?.[1] ?? '';

  const note = async (request: Request) => {
    const text = await request.text();
    const body: unknown = text ? JSON.parse(text) : null;

    writes.push({
      method: request.method,
      path: new URL(request.url).pathname.replace(/^.*\/rasp\//, ''),
      body,
    });

    return body;
  };

  const change = (id: string, next: Partial<ApiRaspReportRow>) => {
    const report = held.get(id);

    if (!report) {
      return raspRefusal(404, 'report_unknown');
    }

    const changed = { ...report, ...next, revision: report.revision + 1 };

    held.set(id, changed);

    return HttpResponse.json({ report: changed });
  };

  server.use(
    http.get(RASP_REPORTS_URLS.period, () => HttpResponse.json(period)),
    http.get(
      RASP_REPORTS_URLS.download,
      () => new HttpResponse('period,package\n', { headers: { 'Content-Type': 'text/csv' } })
    ),
    http.get(RASP_REPORTS_URLS.reports, () => HttpResponse.json({ reports: [...held.values()] })),
    http.get(RASP_REPORTS_URLS.report, ({ request }) => {
      const report = held.get(idIn(request));

      return report ? HttpResponse.json({ report }) : raspRefusal(404, 'report_unknown');
    }),
    http.post(RASP_REPORTS_URLS.reports, async ({ request }) => {
      const report = buildRaspReport((await note(request)) as Partial<ApiRaspReportRow>);

      held.set(report.id, report);

      return HttpResponse.json({ report });
    }),
    http.patch(RASP_REPORTS_URLS.report, async ({ request }) =>
      change(idIn(request), (await note(request)) as Partial<ApiRaspReportRow>)
    ),
    http.post(RASP_REPORTS_URLS.pause, async ({ request }) => {
      await note(request);

      return change(idIn(request), { paused: true });
    }),
    http.post(RASP_REPORTS_URLS.resume, async ({ request }) => {
      await note(request);

      return change(idIn(request), { paused: false });
    }),
    http.delete(RASP_REPORTS_URLS.report, async ({ request }) => {
      const id = idIn(request);
      const report = held.get(id);

      await note(request);

      if (report) {
        held.delete(id);
        deleted.set(id, report);
      }

      return HttpResponse.json({ ok: true });
    }),
    http.post(RASP_REPORTS_URLS.restore, async ({ request }) => {
      const report = deleted.get(idIn(request));

      await note(request);

      if (!report) {
        return raspRefusal(404, 'report_unknown');
      }

      held.set(report.id, report);

      return HttpResponse.json({ report });
    })
  );

  return { period, writes };
}
