import { createFileRoute } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { RaspLicensingPage } from '@/features/rasp';

/* The entitlement ledger, and what expiry means. */
export const Route = createFileRoute('/_authenticated/dashboard_/rasp/licensing')({
  staticData: { pageTitle: () => akMT('rasp.settings.licensing.title') },
  component: RaspLicensingPage,
});
