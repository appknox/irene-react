import { createFileRoute } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { RaspSectionPage } from '@/features/rasp';

/* A heading until this screen is ported; the RASP navigation links here. */
export const Route = createFileRoute('/_authenticated/dashboard_/rasp/assistant')({
  staticData: { pageTitle: () => akMT('rasp.assistant.title') },
  component: () => (
    <RaspSectionPage
      title={akMT('rasp.assistant.title')}
      subtitle={akMT('rasp.assistant.subtitle')}
    />
  ),
});
