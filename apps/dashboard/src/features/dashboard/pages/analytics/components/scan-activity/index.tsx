import { useQuery } from '@tanstack/react-query';
import { useMemo, useRef, useState } from 'react';

import { DateTimeFormat, formatDateTime } from '@irene/translations/date-time';
import { akMT } from '@irene/translations/intl';
import { AkDateRangePicker, type AkDateRange } from '@irene/ui/ak-date-range-picker';
import { akDateRangeShortcuts, endOfToday } from '@irene/ui/ak-date-range-picker/helpers';
import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';

import { useOrganization } from '@/hooks/use-organization';
import { appScansOptions } from '@/queries/analytics';

import { AnalyticsCard } from '../analytics-card';
import { AnalyticsEmpty } from '../analytics-empty';
import { ActivityCalendarSkeleton } from '../analytics-skeletons';
import { countFilesByDate, groupAppsByDate, summariseActivity } from './apps-by-date';
import { dayColours, emptyDayColour } from './day-colours';
import { DayDetailDrawer } from './day-detail-drawer';
import { getYearSegments } from './ranges';
import { YearStrip } from './year-strip';

/**
 * What the span adds up to, above the days that make it up.
 *
 * The strip shades a day without naming a number, so the totals a reader would
 * otherwise count off the cells are stated here.
 *
 * @param props.scanned - How many files the span carried.
 * @param props.busiestDay - The date that carried most of them, and how many.
 * @param props.range - The span, as the picker has it.
 */
function ActivitySummary({
  scanned,
  busiestDay,
  range,
}: Readonly<{
  scanned: number;
  busiestDay?: { day: string; value: number };
  range: AkDateRange;
}>) {
  const [start, end] = range;

  const span = [start, end]
    .filter((date): date is Date => Boolean(date))
    .map((date) => formatDateTime(date, DateTimeFormat.ll))
    .join(' – ');

  return (
    <AkTypography variant="body1" color="textSecondary" data-test-activity-summary>
      {/* The figures stand out of the muted line; the words around them do not. */}
      <span className="[&_b]:font-bold [&_b]:tabular-nums [&_b]:text-foreground">
        {akMT('analyticsModule.scansInRange', { scanned: scanned.toLocaleString() })}
      </span>

      {span && ` · ${span}`}

      {busiestDay && (
        <span className="[&_b]:font-semibold [&_b]:text-foreground">
          {' · '}

          {akMT('analyticsModule.busiestDay', {
            day: formatDateTime(busiestDay.day, DateTimeFormat.ll),
            count: busiestDay.value.toLocaleString(),
          })}
        </span>
      )}
    </AkTypography>
  );
}

/**
 * What the shading means, under the days it shades.
 *
 * The strip carries no axis, so the ramp is the only thing that says a darker
 * day is a busier one.
 */
function ActivityScale() {
  return (
    <div
      className="flex items-center justify-end gap-1.5 pt-3"
      aria-hidden
      data-test-activity-scale
    >
      <AkTypography tag="span" variant="body3" color="textSecondary">
        {akMT('analyticsModule.less')}
      </AkTypography>

      <span className="size-4 rounded-xs" style={{ backgroundColor: emptyDayColour() }} />

      {dayColours().map((colour) => (
        <span key={colour} className="size-4 rounded-xs" style={{ backgroundColor: colour }} />
      ))}

      <AkTypography tag="span" variant="body3" color="textSecondary">
        {akMT('analyticsModule.more')}
      </AkTypography>
    </div>
  );
}

/**
 * How much was scanned on each day of the span.
 *
 * One cell per day shaded by how much was scanned on it, which answers when
 * the scanning happened at a glance. The cell carries one number, so the apps
 * behind it are named in its tooltip and read in full in a drawer.
 *
 * @param props.range - The span to draw.
 * @param props.onRangeChange - Called with the span the picker was set to.
 */
export function ScanActivity({
  range,
  onRangeChange,
}: Readonly<{ range: AkDateRange; onRangeChange: (range: AkDateRange) => void }>) {
  const organizationId = useOrganization().selectedId();
  const pointer = useRef({ x: 0, y: 0 });

  const [readingDay, setReadingDay] = useState<string>();
  const [start, end] = range;

  const { data: scans, isPending } = useQuery(
    appScansOptions(organizationId, start?.toISOString() ?? '', end?.toISOString() ?? '')
  );

  const appsByDate = useMemo(() => groupAppsByDate(scans ?? []), [scans]);
  const filesByDate = useMemo(() => countFilesByDate(appsByDate), [appsByDate]);

  const summary = useMemo(() => summariseActivity(filesByDate), [filesByDate]);

  const segments = useMemo(
    () => getYearSegments(start ?? new Date(), end ?? new Date()),
    [start, end]
  );

  return (
    <AnalyticsCard
      title={akMT('analyticsModule.appsScannedOverTime')}
      actions={
        <AkDateRangePicker
          value={range}
          onChange={onRangeChange}
          shortcuts={akDateRangeShortcuts({
            yearToDate: akMT('analyticsModule.yearToDate'),
            last3Months: akMT('analyticsModule.last3Months'),
            last6Months: akMT('analyticsModule.last6Months'),
            lastYear: akMT('analyticsModule.lastYear'),
          })}
          maxDate={endOfToday()}
          fromLabel={akMT('fromDate')}
          toLabel={akMT('toDate')}
          previousMonthLabel={akMT('previous')}
          nextMonthLabel={akMT('next')}
          daysLabel={akMT('analyticsModule.days')}
          formatDate={(date) => formatDateTime(date, DateTimeFormat.ll)}
        />
      }
    >
      <DayDetailDrawer
        day={readingDay}
        apps={readingDay ? (appsByDate.get(readingDay) ?? []) : []}
        onClose={() => setReadingDay(undefined)}
      />

      {isPending && <ActivityCalendarSkeleton years={segments.length} />}

      {!isPending && filesByDate.length === 0 && (
        <AnalyticsEmpty message={akMT('analyticsModule.nothingScannedInRange')} />
      )}

      {!isPending && filesByDate.length > 0 && (
        <ActivitySummary scanned={summary.scanned} busiestDay={summary.busiestDay} range={range} />
      )}

      {/* A span headed by year labels needs room above the first of them; a lone strip does not. */}
      {!isPending && filesByDate.length > 0 && (
        <div
          className={cn(
            'flex flex-col divide-y divide-divider',
            segments.length > 1 ? 'pt-3' : 'pt-1'
          )}
          onMouseMove={(event) => {
            pointer.current = { x: event.clientX, y: event.clientY };
          }}
          data-test-scan-activity
        >
          {segments.map((segment) => (
            <YearStrip
              key={segment.year}
              segment={segment}
              filesByDate={filesByDate}
              appsByDate={appsByDate}
              isYearNamed={segments.length > 1}
              pointer={pointer}
              onDayClick={setReadingDay}
            />
          ))}
        </div>
      )}

      {!isPending && filesByDate.length > 0 && <ActivityScale />}
    </AnalyticsCard>
  );
}
