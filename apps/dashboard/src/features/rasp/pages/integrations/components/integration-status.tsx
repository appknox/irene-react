import { akMT } from '@irene/translations/intl';
import { RaspStatusChip } from '@/features/rasp/components/rasp-status-chip';
import type { RaspIntegrationStatus } from '@irene/api/services/rasp';

import { INTEGRATION_CHIP } from '../utils';

/** Whether an integration takes events, as a chip. */
export const IntegrationStatus = ({ status }: Readonly<{ status: RaspIntegrationStatus }>) => (
  <RaspStatusChip
    status={INTEGRATION_CHIP[status]}
    label={akMT(`rasp.integrations.status.${status}`)}
  />
);
