import { createFileRoute } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { RaspSectionPage } from '@/features/rasp';

/* A heading until this screen is ported; the RASP navigation links here. */
export const Route = createFileRoute('/_authenticated/dashboard_/rasp/installs')({
  staticData: { pageTitle: () => akMT('rasp.installs.title') },
  component: () => (
    <RaspSectionPage
      title={akMT('rasp.installs.title')}
      subtitle={akMT('rasp.installs.subtitle')}
    />
  ),
});
