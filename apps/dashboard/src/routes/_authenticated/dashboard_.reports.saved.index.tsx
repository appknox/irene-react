import { createFileRoute, stripSearchParams } from '@tanstack/react-router';
import { z } from 'zod';

import { akMT } from '@irene/translations/intl';
import { SavedReportsPage } from '@/features/reports/pages/saved-reports';
import { SAVED_REPORT_SORTS } from '@/features/reports/pages/saved-reports/arrange';

/** What the list opens with, which the address leaves out. */
const SAVED_REPORTS_SEARCH_DEFAULTS = { search: '', sort: 'updated' } as const;

export const Route = createFileRoute('/_authenticated/dashboard_/reports/saved/')({
  staticData: { pageTitle: () => akMT('reportModule.savedReports.title') },

  /*
    The search and the order live in the address, so a reload or a link keeps
    them. `catch` keeps a hand-edited address from erroring the page, and the
    defaults are stripped so an untouched list has a clean address.
  */
  validateSearch: z.object({
    search: z.string().max(200).default('').catch(''),
    sort: z.enum(SAVED_REPORT_SORTS).default('updated').catch('updated'),
  }),
  search: { middlewares: [stripSearchParams(SAVED_REPORTS_SEARCH_DEFAULTS)] },
  component: SavedReportsPage,
});
