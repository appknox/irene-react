import { useQuery } from '@tanstack/react-query';
import { useRef, type ReactNode } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkDrawer, AkDrawerBody, AkDrawerContent, AkDrawerHeader } from '@irene/ui/ak-drawer';
import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { AkTypography } from '@irene/ui/ak-typography';

import {
  raspThreatDeviceOptions,
  raspThreatEventOptions,
  raspThreatPatternsOptions,
} from '@/features/rasp/queries/threats';

import { RaspErrorState } from '@/features/rasp/components/rasp-states';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';

import { useThreatsSearch } from '../use-threats-search';
import { DeviceDetails } from './device-details';
import { EventDetails } from './event-details';
import { PatternDetails } from './pattern-details';

/** A drawer's facts before they have arrived. */
const DetailsSkeleton = () => (
  <AkDrawerBody>
    <div role="status" className="flex flex-col gap-4">
      <span className="sr-only">{akMT('rasp.threats.drawer.loading')}</span>

      <AkSkeleton className="h-6 w-52" />

      {['60%', '45%', '55%', '40%', '65%', '50%'].map((width) => (
        <span key={width} className="grid grid-cols-[140px_1fr] gap-3">
          <AkSkeleton className="h-4 w-24" />

          <AkSkeleton className="h-4" width={width} />
        </span>
      ))}
    </div>
  </AkDrawerBody>
);

/** What a drawer shows of a read: its facts, a placeholder of them, or why there are none. */
function Read<T>({
  query,
  children,
}: Readonly<{
  query: { data: T | undefined; isError: boolean; error: unknown; refetch: () => unknown };
  children: (data: T) => ReactNode;
}>) {
  if (query.data !== undefined) {
    return children(query.data);
  }

  return query.isError ? (
    <RaspErrorState error={query.error} onRetry={() => void query.refetch()} />
  ) : (
    <DetailsSkeleton />
  );
}

function EventDrawer({ id }: Readonly<{ id: string }>) {
  const event = useQuery(raspThreatEventOptions(useRaspOrganizationId(), id));

  return <Read query={event}>{(data) => <EventDetails event={data} />}</Read>;
}

function DeviceDrawer({ id }: Readonly<{ id: string }>) {
  const device = useQuery(raspThreatDeviceOptions(useRaspOrganizationId(), id));

  return <Read query={device}>{(data) => <DeviceDetails device={data} />}</Read>;
}

/** A pattern has no address of its own, so it is found among those of the last 24 hours. */
function PatternDrawer({ id }: Readonly<{ id: string }>) {
  const { scope } = useThreatsSearch();
  const patterns = useQuery(raspThreatPatternsOptions(useRaspOrganizationId(), scope));

  return (
    <Read query={patterns}>
      {(rows) => {
        const pattern = rows.find((row) => row.id === id);

        return pattern ? (
          <PatternDetails pattern={pattern} />
        ) : (
          <AkDrawerBody>
            <AkTypography>{akMT('rasp.threats.patterns.empty')}</AkTypography>
          </AkDrawerBody>
        );
      }}
    </Read>
  );
}

/**
 * The one drawer of Threat Center, open on the event, device or pattern the
 * address names. Moving from an event to its device changes what it shows, and
 * closing it returns the focus to what opened it.
 */
export function ThreatDrawer() {
  const { search, closeDrawer } = useThreatsSearch();
  const opener = useRef<Element | null>(null);
  const { event, device, pattern } = search;

  const titleKey = (event && 'event') || (device && 'device') || 'pattern';

  return (
    <AkDrawer
      open={Boolean(event ?? device ?? pattern)}
      onOpenChange={(isOpen) => !isOpen && closeDrawer()}
    >
      <AkDrawerContent
        className="w-130 max-w-full"
        aria-describedby={undefined}
        onOpenAutoFocus={() => {
          opener.current = document.activeElement;
        }}
        onCloseAutoFocus={(closing) => {
          closing.preventDefault();

          if (opener.current instanceof HTMLElement) {
            opener.current.focus();
          }
        }}
        data-test-rasp-threat-drawer
      >
        <AkDrawerHeader
          title={akMT(`rasp.threats.drawer.${titleKey}`)}
          closeLabel={akMT('close')}
        />

        {event && <EventDrawer key={event} id={event} />}
        {!event && device && <DeviceDrawer key={device} id={device} />}
        {!event && !device && pattern && <PatternDrawer id={pattern} />}
      </AkDrawerContent>
    </AkDrawer>
  );
}
