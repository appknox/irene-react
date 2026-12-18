import { createFileRoute } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { RaspSettingsLayout } from '@/features/rasp';

/* Settings: its header and tabs around whichever tab is open. */
export const Route = createFileRoute('/_authenticated/dashboard_/rasp/settings')({
  staticData: { pageTitle: () => akMT('rasp.settings.title') },
  component: RaspSettingsLayout,
});
