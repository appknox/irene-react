/**
 * The scenario data the fake Luna in `@tests/luna` plays: one report of open
 * findings per app, the steps a turn walks through, the questions it can ask
 * and the actions it can propose. Fixed rather than faker-built, because the
 * fake decides a turn's outcome from the words typed and tests click the
 * options by name.
 */
import type { ApiQuestionCall, ApiTurnAction } from '@irene/api/services/conversation';
import type { ApiReport, ApiReportPreview } from '@irene/api/services/report';

import type {
  ApiReportChart,
  ApiReportRow,
  ApiSavedReportColumn,
} from '@irene/api/services/saved-report';

/** The apps the mock report counts findings for, with their platform. */
const APPS: {
  app: string;
  platform: 'Android' | 'iOS';
  critical: number;
  high: number;
  medium: number;
  low: number;
}[] = [
  { app: 'com.appknox.mfva', platform: 'Android', critical: 2, high: 5, medium: 15, low: 2 },
  { app: 'com.demo.banking', platform: 'Android', critical: 2, high: 2, medium: 8, low: 6 },
  { app: 'com.demo.wallet', platform: 'Android', critical: 0, high: 5, medium: 5, low: 6 },
  { app: 'com.demo.insure', platform: 'Android', critical: 2, high: 3, medium: 6, low: 5 },
  { app: 'com.demo.travel.ios', platform: 'iOS', critical: 1, high: 4, medium: 9, low: 3 },
  { app: 'com.demo.shop.ios', platform: 'iOS', critical: 0, high: 2, medium: 12, low: 8 },
  { app: 'com.demo.pay.ios', platform: 'iOS', critical: 3, high: 6, medium: 7, low: 1 },
  { app: 'com.demo.health.ios', platform: 'iOS', critical: 0, high: 1, medium: 4, low: 9 },
  { app: 'com.demo.chat', platform: 'Android', critical: 1, high: 3, medium: 5, low: 4 },
  { app: 'com.demo.maps.ios', platform: 'iOS', critical: 0, high: 0, medium: 6, low: 2 },
];

const COLUMNS: ApiSavedReportColumn[] = [
  { field: 'app', label: 'App', type: 'string', is_default: true },
  { field: 'critical', label: 'Critical', type: 'integer', is_default: true },
  { field: 'high', label: 'High', type: 'integer', is_default: true },
  { field: 'medium', label: 'Medium', type: 'integer', is_default: true },
  { field: 'low', label: 'Low', type: 'integer', is_default: true },
  { field: 'total', label: 'Total', type: 'integer', is_default: true },
  { field: 'platform', label: 'Platform', type: 'string', is_default: false },
];

/** What a mock report is narrowed to. */
export type MockReportScope = 'all' | 'android';

/** The apps in a scope, as the table's rows. */
const rowsFor = (scope: MockReportScope): ApiReportRow[] =>
  APPS.filter((app) => scope === 'all' || app.platform === 'Android').map((app) => ({
    ...app,
    total: app.critical + app.high + app.medium + app.low,
  }));

/** How many rows the mock report has, by what it covers. */
export const MOCK_ROW_COUNT = { all: 10, android: 5 } as const;

/** The title a mock report carries. */
export const MOCK_REPORT_TITLE = 'Open Findings By Severity Per App';

/**
 * The mock report's preview: open findings by severity per app, as the design
 * shows, narrowed to the Android apps when asked.
 *
 * @param scope - Which apps the report covers.
 * @param page - The page of rows asked for.
 * @returns A preview with a bar chart of every row.
 */
export function buildMockPreview(
  scope: MockReportScope,
  page: { limit: number; offset: number }
): ApiReportPreview {
  const rows = rowsFor(scope);

  return {
    title: MOCK_REPORT_TITLE,
    description: '',
    columns: COLUMNS,
    data: rows.slice(page.offset, page.offset + page.limit),
    pagination: { count: rows.length, limit: page.limit, offset: page.offset },
    filter_details: [
      {
        id: 'report',
        model_name: 'Report Data',
        has_filters: scope === 'android',
        fields: COLUMNS.map(({ field, label, type }) => ({
          field,
          label,
          type,
          is_nullable: false,
        })),
      },
    ],
    charts: [
      {
        id: 'c1',
        title: MOCK_REPORT_TITLE,
        chart: MOCK_CHART,
        columns: COLUMNS,
        data: rows,
      },
    ],
  };
}

/** How the mock report is drawn: findings per app, split by severity. */
const MOCK_CHART: ApiReportChart = {
  type: 'bar',
  x: 'app',
  y: ['critical', 'high', 'medium', 'low'],
  series: null,
};

/**
 * The mock report as the report endpoint sends it.
 *
 * @param id - The report's id.
 * @returns The report.
 */
export const buildMockReport = (id: number): ApiReport => ({
  id,
  title: MOCK_REPORT_TITLE,
  description: 'Open findings by severity for each app, from the latest build of each app.',
  report_type: 'xlsx',
  columns: COLUMNS,
  charts: [{ id: 'c1', title: MOCK_REPORT_TITLE, chart: MOCK_CHART }],
  turn: null,
  based_on: null,
  created_on: new Date().toISOString(),
});

/** The steps a mock turn walks through, with when each is reached as a share of the turn. */
export const MOCK_STEPS = [
  { at: 0.05, kind: 'reading_models', label: 'Understanding your question' },
  { at: 0.25, kind: 'writing_query', label: 'Looking up the findings data' },
  { at: 0.4, kind: 'running_query', label: 'Running the query' },
  { at: 0.55, kind: 'running_query', label: 'Running the query' },
  { at: 0.75, kind: 'checking', label: 'Choosing a chart' },
  { at: 0.9, kind: 'answering', label: 'Writing the answer' },
] as const;

/** The question call a mock turn ends on when the message is ambiguous: two questions answered together. */
export const MOCK_QUESTION_CALLS: ApiQuestionCall[] = [
  {
    id: 'call-1',
    questions: [
      {
        header: 'Apps',
        question: 'Which apps should the report cover?',
        options: [
          { label: 'All apps', description: 'Every app in the organization' },
          { label: 'Android only', description: 'The apps published for Android' },
          { label: 'iOS only', description: 'The apps published for iOS' },
        ],
        multi_select: false,
      },
      {
        header: 'Severity',
        question: 'Which severities do you want to see?',
        options: [{ label: 'Critical' }, { label: 'High' }, { label: 'Medium' }, { label: 'Low' }],
        multi_select: true,
      },
    ],
  },
];

/** What a message asks Luna to do with the report on screen, by the words it uses; null when it asks for none. */
export function readMockAction(message: string): ApiTurnAction | null {
  const text = message.toLowerCase();

  if (/\b(email|schedule)\b/.test(text)) {
    return { name: 'schedule_email', every_days: Number(/(\d{1,4}) days/.exec(text)?.[1] ?? 10) };
  }

  if (/\bdashboard\b/.test(text)) {
    return { name: 'add_to_dashboard' };
  }

  if (/\b(download|csv|excel|xlsx)\b/.test(text)) {
    return { name: 'download', report_type: /\b(csv)\b/.test(text) ? 'csv' : 'xlsx' };
  }

  if (/\bsave\b/.test(text)) {
    return { name: 'save' };
  }

  return null;
}

/** The follow-ups a mock report offers. */
export const MOCK_SUGGESTIONS = [
  'Only Android apps',
  'Email this every 10 days',
  'Add a column for owner',
];
