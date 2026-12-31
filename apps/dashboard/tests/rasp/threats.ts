import { http, HttpResponse } from 'msw';

import {
  RaspEndpoints,
  type ApiRaspAppRow,
  type ApiRaspThreatChart,
  type ApiRaspThreatDevice,
  type ApiRaspThreatEventDetail,
  type ApiRaspThreatHealth,
  type ApiRaspThreatPattern,
  type ApiRaspThreatSummary,
  type ApiRaspTopApp,
  type ApiRaspTopDetection,
} from '@irene/api/services/rasp';

import {
  buildRaspThreatBucket,
  buildRaspThreatDevice,
  buildRaspThreatEvent,
  buildRaspThreatHealth,
  buildRaspThreatPattern,
  buildRaspThreatSummary,
} from '@tests/factories/rasp-threats';

import { buildRaspAppRow } from '@tests/factories';
import { raspUrl } from '@tests/rasp/common';
import { server } from '@tests/server';

/** The URL patterns of every endpoint Threat Center reads, for a test that overrides one. */
export const RASP_THREATS_URLS = {
  apps: raspUrl(RaspEndpoints.apps('*')),
  summary: raspUrl(RaspEndpoints.threatCenter('*', 'summary')),
  chart: raspUrl(RaspEndpoints.threatCenter('*', 'chart')),
  topDetections: raspUrl(RaspEndpoints.threatCenter('*', 'top-detections')),
  topApps: raspUrl(RaspEndpoints.threatCenter('*', 'top-apps')),
  patterns: raspUrl(RaspEndpoints.threatCenter('*', 'patterns')),
  health: raspUrl(RaspEndpoints.threatCenter('*', 'health')),
  events: raspUrl(RaspEndpoints.threatCenter('*', 'events')),
  event: raspUrl(RaspEndpoints.threatCenter('*', 'events', '*')),
  devices: raspUrl(RaspEndpoints.threatCenter('*', 'devices')),
  device: raspUrl(RaspEndpoints.threatCenter('*', 'devices', '*')),
};

/** What Threat Center's endpoints answer; anything left out takes a factory's value. */
export interface RaspThreatsScenario {
  apps?: ApiRaspAppRow[];
  summary?: ApiRaspThreatSummary;
  chart?: ApiRaspThreatChart;
  topDetections?: ApiRaspTopDetection[];
  topApps?: ApiRaspTopApp[];
  patterns?: ApiRaspThreatPattern[];
  health?: ApiRaspThreatHealth;
  events?: ApiRaspThreatEventDetail[];
  devices?: ApiRaspThreatDevice[];

  /** How many rows each list has, past the page; the page's length unless given. */
  count?: number;
  countIsExact?: boolean;
}

/** The moment the mocked first page of events was read. */
export const RASP_EVENTS_UNTIL = '2026-12-20T12:00:00Z';

/**
 * Answers every read of Threat Center for the current test, and records the
 * reads. One event or device is answered from its list, 404 when absent.
 *
 * @param scenario - The answers to pin.
 * @returns The answers given, and the queries received under each endpoint's name.
 */
export function mockRaspThreatCenter(scenario: RaspThreatsScenario = {}) {
  const answers = {
    apps: scenario.apps ?? [buildRaspAppRow()],
    summary: scenario.summary ?? buildRaspThreatSummary(),
    chart: scenario.chart ?? {
      bucketHours: 24,
      buckets: [buildRaspThreatBucket()],
      policies: [],
    },
    topDetections: scenario.topDetections ?? [],
    topApps: scenario.topApps ?? [],
    patterns: scenario.patterns ?? [buildRaspThreatPattern()],
    health: scenario.health ?? buildRaspThreatHealth(),
    events: scenario.events ?? [buildRaspThreatEvent()],
    devices: scenario.devices ?? [buildRaspThreatDevice()],
  };

  const reads: Array<{ read: string; query: Record<string, string> }> = [];
  const countIsExact = scenario.countIsExact ?? true;

  const answer = (read: keyof typeof RASP_THREATS_URLS, body: object) =>
    http.get(RASP_THREATS_URLS[read], ({ request }) => {
      reads.push({ read, query: Object.fromEntries(new URL(request.url).searchParams) });

      return HttpResponse.json(body);
    });

  const answerOne = (read: 'event' | 'device', rows: Array<{ id: string }>) =>
    http.get(RASP_THREATS_URLS[read], ({ request }) => {
      const row = rows.find(({ id }) => new URL(request.url).pathname.endsWith(`/${id}`));

      return row
        ? HttpResponse.json(row)
        : HttpResponse.json({ reason: 'not_found', detail: 'no such row' }, { status: 404 });
    });

  server.use(
    answer('apps', { apps: answers.apps }),
    answer('summary', answers.summary),
    answer('chart', answers.chart),
    answer('topDetections', { results: answers.topDetections }),
    answer('topApps', { results: answers.topApps }),
    answer('patterns', { results: answers.patterns }),
    answer('health', answers.health),
    answer('events', {
      count: scenario.count ?? answers.events.length,
      countIsExact,
      until: RASP_EVENTS_UNTIL,
      results: answers.events,
    }),
    answer('devices', {
      count: scenario.count ?? answers.devices.length,
      countIsExact,
      results: answers.devices,
    }),
    answerOne('event', answers.events),
    answerOne('device', answers.devices)
  );

  return {
    ...answers,

    /** The query of the newest read of one endpoint. */
    lastRead: (read: keyof typeof RASP_THREATS_URLS) =>
      reads.filter((made) => made.read === read).at(-1)?.query,
  };
}
