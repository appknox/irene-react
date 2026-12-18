import { createFileRoute } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { RaspPolicyMessages } from '@/features/rasp';

/* The texts an app's policy shows on the device. */
export const Route = createFileRoute('/_authenticated/dashboard_/rasp/policy/messages')({
  staticData: { pageTitle: () => akMT('rasp.policy.tabs.messages') },
  component: function PolicyMessagesRoute() {
    const { app } = Route.useSearch();
    const navigate = Route.useNavigate();

    return (
      <RaspPolicyMessages
        app={app}
        onAppChange={(next) => void navigate({ search: { app: next } })}
      />
    );
  },
});
