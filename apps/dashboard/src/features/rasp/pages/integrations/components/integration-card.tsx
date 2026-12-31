import type { ReactNode } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { AkTypography } from '@irene/ui/ak-typography';
import type { RaspIntegrationStatus } from '@irene/api/services/rasp';

import { RaspStatusChip } from '@/features/rasp/components/rasp-status-chip';

import { IntegrationStatus } from './integration-status';

/** Props for `IntegrationCard`. */
interface IntegrationCardProps {
  id: 'splunk' | 'webhooks';
  logo: ReactNode;
  name: string;
  text: string;
  isLoading: boolean;
  status: RaspIntegrationStatus | undefined;
  manage: ReactNode;
  onConnect?: () => void;
}

/**
 * One kind of integration: what it does, and whether it is connected.
 *
 * @param props.id - Which kind it is.
 * @param props.logo - Its mark.
 * @param props.name - Its name.
 * @param props.text - What it does.
 * @param props.isLoading - Whether its status is still being read.
 * @param props.status - Its status, undefined when it is not connected.
 * @param props.manage - The link to its page.
 * @param props.onConnect - Connects it; not offered without it.
 */
export const IntegrationCard = ({
  id,
  logo,
  name,
  text,
  isLoading,
  status,
  manage,
  onConnect,
}: Readonly<IntegrationCardProps>) => (
  <section
    className="flex min-w-0 flex-col rounded-lg border border-border bg-background"
    data-test-rasp-integration-card={id}
  >
    <div className="flex flex-1 items-start gap-4 p-4">
      <span aria-hidden className="flex size-10 shrink-0 items-center justify-center">
        {logo}
      </span>

      <div className="flex min-w-0 flex-col gap-1">
        <AkTypography tag="h2" variant="subtitle1">
          {name}
        </AkTypography>

        <AkTypography variant="body2" color="textSecondary">
          {text}
        </AkTypography>
      </div>
    </div>

    <div className="flex min-h-14 items-center justify-between gap-3 border-t border-border px-4">
      {isLoading ? (
        <>
          <AkSkeleton className="h-5.5 w-20" />

          <AkSkeleton className="h-8 w-20" />
        </>
      ) : (
        <>
          {status === 'active' && (
            <RaspStatusChip status="ok" label={akMT('rasp.integrations.integrated')} />
          )}

          {status && status !== 'active' && <IntegrationStatus status={status} />}
          {status && manage}
          {!status && <span />}

          {!status && onConnect && (
            <AkButton size="sm" onClick={onConnect}>
              {akMT('rasp.integrations.connect')}
            </AkButton>
          )}
        </>
      )}
    </div>
  </section>
);
