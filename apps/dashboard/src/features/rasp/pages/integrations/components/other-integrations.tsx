import { akMT } from '@irene/translations/intl';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiRaspIntegrationRow } from '@irene/api/services/rasp';

import { RaspPanel } from '@/features/rasp/components/rasp-panel';

import { kindName } from '../utils';
import { IntegrationMenu } from './integration-menu';
import { IntegrationStatus } from './integration-status';

/** Props for `OtherIntegrations`. */
interface OtherIntegrationsProps {
  integrations: ApiRaspIntegrationRow[];
  canWrite: boolean;
}

/**
 * The integrations of kinds this console no longer adds. They still get
 * events, so they are listed until someone deletes them.
 *
 * @param props.integrations - The integrations.
 * @param props.canWrite - Whether the member may pause and delete them.
 */
export const OtherIntegrations = ({ integrations, canWrite }: Readonly<OtherIntegrationsProps>) => (
  <RaspPanel
    title={akMT('rasp.integrations.others.title')}
    note={akMT('rasp.integrations.others.note')}
  >
    <ul className="flex flex-col divide-y divide-border">
      {integrations.map((integration) => (
        <li
          key={integration.id}
          className="flex items-center justify-between gap-3 px-4 py-2"
          data-test-rasp-other-integration
        >
          <div className="min-w-0">
            <AkTypography noWrap title={integration.name}>
              {integration.name || kindName(integration.kind)}
            </AkTypography>

            <AkTypography variant="body2" color="textSecondary">
              {kindName(integration.kind)}
            </AkTypography>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <IntegrationStatus status={integration.status} />
            {canWrite && <IntegrationMenu integration={integration} />}
          </div>
        </li>
      ))}
    </ul>
  </RaspPanel>
);
