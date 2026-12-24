import { faker } from '@faker-js/faker';

import type { ApiReport, ApiReportPreview } from '@irene/api/services/report';
import type { ApiReportRow, ApiSavedReportColumn } from '@irene/api/services/saved-report';

/** The columns of the default report: an app, its severity and its findings. */
export const buildReportColumns = (): ApiSavedReportColumn[] => [
  { field: 'app', label: `${faker.lorem.word()} app`, type: 'string', is_default: true },
  { field: 'severity', label: `${faker.lorem.word()} severity`, type: 'string', is_default: true },
  { field: 'findings', label: `${faker.lorem.word()} findings`, type: 'integer', is_default: true },
  { field: 'id', label: `${faker.lorem.word()} id`, type: 'integer', is_default: false },
];

/** A report Luna made, drawing a bar chart of findings per app unless a test pins other charts. */
export const buildReport = (overrides: Partial<ApiReport> = {}): ApiReport => ({
  id: faker.number.int({ min: 1, max: 99999 }),
  title: faker.lorem.words(4),
  description: faker.lorem.sentence(),
  report_type: 'xlsx',
  columns: buildReportColumns(),
  charts: [
    {
      id: 'c1',
      title: faker.lorem.words(3),
      chart: { type: 'bar', x: 'app', y: ['findings'], series: null },
    },
  ],
  turn: faker.number.int({ min: 1, max: 99999 }),
  based_on: null,
  created_on: faker.date.recent().toISOString(),
  ...overrides,
});

/** A page of a report: its rows, the filters on offer and a bar chart of findings per app. */
export const buildReportPreview = (
  overrides: Partial<ApiReportPreview> = {},
  rows: ApiReportRow[] = [
    { app: faker.internet.domainName(), severity: 'High', findings: 3, id: 1 },
    { app: faker.internet.domainName(), severity: 'Low', findings: 1, id: 2 },
  ]
): ApiReportPreview => {
  const columns = overrides.columns ?? buildReportColumns();

  return {
    title: faker.lorem.words(4),
    description: faker.lorem.sentence(),
    columns,
    data: rows,
    pagination: { count: rows.length, limit: 10, offset: 0 },
    filter_details: [
      {
        id: 'report',
        model_name: 'Report Data',
        has_filters: true,
        fields: columns.map((column) => ({
          field: column.field,
          label: column.label,
          type: column.type,
          is_nullable: false,
          ...(column.field === 'severity'
            ? { choices: ['High', 'Low'].map((value) => ({ value, label: value })) }
            : {}),
        })),
      },
    ],
    charts: [
      {
        id: 'c1',
        title: faker.lorem.words(3),
        chart: { type: 'bar', x: 'app', y: ['findings'], series: null },
        columns,
        data: rows,
      },
    ],
    ...overrides,
  };
};
