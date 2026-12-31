import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkTypography } from '@irene/ui/ak-typography';

import { RaspErrorState, RaspLoadingState } from '@/features/rasp/components/rasp-states';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { formatThreatTime, raspDetectionName } from '@/features/rasp/pages/threats/utils';
import { raspThreatEventsOptions } from '@/features/rasp/queries/threats';

import { useThreatsSearch } from '../use-threats-search';

/** A titled part of a drawer. */
export function DetailsSection({
  title,
  action,
  children,
}: Readonly<{ title: string; action?: ReactNode; children: ReactNode }>) {
  return (
    <section className="flex flex-col gap-3 border-t border-border pt-4">
      <div className="flex items-center justify-between gap-3">
        <AkTypography tag="h3" variant="subtitle1">
          {title}
        </AkTypography>

        {action}
      </div>

      {children}
    </section>
  );
}

/**
 * A device's newest events of the last 30 days, each opening in the drawer.
 *
 * @param props.device - The device, by its `id`.
 * @param props.except - An event to leave out, the one already open.
 */
export function DeviceEvents({ device, except }: Readonly<{ device: string; except?: string }>) {
  const { openDrawer } = useThreatsSearch();

  const events = useQuery(
    raspThreatEventsOptions(useRaspOrganizationId(), { range: '30d', device, limit: 10 })
  );

  if (events.isPending) {
    return <RaspLoadingState />;
  }

  if (!events.data) {
    return <RaspErrorState error={events.error} onRetry={() => void events.refetch()} />;
  }

  const rows = events.data.results.filter((event) => event.id !== except);

  if (rows.length === 0) {
    return (
      <AkTypography variant="body2" color="textSecondary">
        {akMT('rasp.threats.drawer.noOtherEvents')}
      </AkTypography>
    );
  }

  return (
    <ul className="flex flex-col divide-y divide-border">
      {rows.map((event) => (
        <li key={event.id}>
          <button
            type="button"
            className="
              flex w-full cursor-pointer justify-between gap-3 py-2 text-left
              hover:bg-hover-light
            "
            onClick={() => openDrawer({ event: event.id })}
            data-test-rasp-device-event
          >
            <span className="truncate">{raspDetectionName(event.detection)}</span>

            <span className="shrink-0 text-foreground-muted">
              {formatThreatTime(event.receivedAt)}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
