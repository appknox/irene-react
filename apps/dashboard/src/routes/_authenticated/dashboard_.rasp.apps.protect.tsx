import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';

import { akMT } from '@irene/translations/intl';
import { RaspProtectPage } from '@/features/rasp';

/* Wraps a finished binary; reached from the Apps header and from an app. */
export const Route = createFileRoute('/_authenticated/dashboard_/rasp/apps/protect')({
  staticData: { pageTitle: () => akMT('rasp.apps.protect.title') },

  validateSearch: z.object({
    /* The app to protect, when the flow was opened from one. */
    app: z.string().max(255).optional(),

    /* The build started, so a refresh follows it rather than starting over. */
    build: z.string().max(255).optional(),
  }),

  component: function ProtectRoute() {
    const { app, build } = Route.useSearch();

    return <RaspProtectPage initialAppId={app} buildId={build} />;
  },
});
