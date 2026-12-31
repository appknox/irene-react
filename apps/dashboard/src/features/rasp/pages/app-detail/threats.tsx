import { akMT } from '@irene/translations/intl';
import { AkTabs, AkTabsList, AkTabsTrigger } from '@irene/ui/ak-tabs';

import {
  RaspThreatsOfAppContext,
  useThreatsSearch,
} from '@/features/rasp/pages/threats/use-threats-search';

import { ThreatDrawer } from '@/features/rasp/pages/threats/components/threat-drawer';
import { ThreatFilters } from '@/features/rasp/pages/threats/components/threat-filters';
import { RaspThreatDevicesPage } from '@/features/rasp/pages/threats/devices';
import { RaspThreatEventsPage } from '@/features/rasp/pages/threats/events';
import { RASP_APP_THREAT_VIEWS } from '@/features/rasp/pages/threats/search';

/** The switch between the app's events and its devices, and the list it shows. */
function AppThreatLists() {
  const { search, changeView } = useThreatsSearch();
  const { view = 'events' } = search;

  return (
    <>
      <ThreatFilters isList>
        <AkTabs
          value={view}
          onValueChange={(next) =>
            changeView(RASP_APP_THREAT_VIEWS.find((offered) => offered === next))
          }
        >
          <AkTabsList variant="segmented" aria-label={akMT('rasp.apps.detail.threatsView')}>
            {RASP_APP_THREAT_VIEWS.map((offered) => (
              <AkTabsTrigger key={offered} value={offered}>
                {akMT(`rasp.threats.tabs.${offered}`)}
              </AkTabsTrigger>
            ))}
          </AkTabsList>
        </AkTabs>
      </ThreatFilters>

      {view === 'events' ? <RaspThreatEventsPage /> : <RaspThreatDevicesPage />}

      <ThreatDrawer />
    </>
  );
}

/**
 * An app's Threats tab: Threat Center's events and devices, of this app alone.
 *
 * @param props.appId - The app.
 */
export function RaspAppThreats({ appId }: Readonly<{ appId: string }>) {
  return (
    <RaspThreatsOfAppContext value={appId}>
      <AppThreatLists />
    </RaspThreatsOfAppContext>
  );
}
