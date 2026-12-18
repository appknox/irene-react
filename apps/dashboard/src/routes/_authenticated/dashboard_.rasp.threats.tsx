import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';

import { akMT } from '@irene/translations/intl';
import { RASP_EVENT_SEVERITIES } from '@/features/rasp';

/* The Threats section: its Events and Patterns tabs, each a route of its own beneath it. */
export const Route = createFileRoute('/_authenticated/dashboard_/rasp/threats')({
  staticData: { pageTitle: () => akMT('rasp.threats.title') },

  /* The investigation's filters, so a link reproduces them; a value out of range is dropped. */
  validateSearch: z.object({
    /* The app an app's Threats tab, or a pattern's drill, opens the events on. */
    app: z.string().max(255).optional().catch(undefined),

    /* The threat a pattern's drill opens the events on. */
    threat: z.string().max(255).optional().catch(undefined),

    severity: z.enum(RASP_EVENT_SEVERITIES).optional().catch(undefined),

    /* The one event a link opens, whether or not it is on the page shown. */
    event: z.string().max(255).optional().catch(undefined),

    /* The server's opaque cursor of the page shown. */
    cursor: z.string().max(1024).optional().catch(undefined),
  }),
});
