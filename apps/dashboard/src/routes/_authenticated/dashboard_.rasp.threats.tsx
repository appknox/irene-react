import { createFileRoute } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { RaspSectionPage } from '@/features/rasp';

/* A heading until this screen is ported; the RASP navigation links here. */
export const Route = createFileRoute('/_authenticated/dashboard_/rasp/threats')({
  staticData: { pageTitle: () => akMT('rasp.threats.title') },
  component: () => (
    <RaspSectionPage title={akMT('rasp.threats.title')} subtitle={akMT('rasp.threats.subtitle')} />
  ),
});
