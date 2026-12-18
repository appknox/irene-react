import { createFileRoute } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { RaspPolicyDefault } from '@/features/rasp';

/* The monitor policy apps enrolled from now on start with. */
export const Route = createFileRoute('/_authenticated/dashboard_/rasp/policy/default')({
  staticData: { pageTitle: () => akMT('rasp.policy.tabs.default') },
  component: RaspPolicyDefault,
});
