import dayjs from 'dayjs';

import { akMT, getIntl } from '@irene/translations/intl';

import type {
  ApiRaspReportPeriod,
  ApiRaspReportRequest,
  ApiRaspThreatBucket,
} from '@irene/api/services/rasp';

/** The most people one report goes to, as rasp-api limits it. */
export const MOST_RECIPIENTS = 20;

/** The longest report name rasp-api accepts. */
export const LONGEST_NAME = 60;

const FULL_ADDRESS = /^[^\s@,;<>"]+@[^\s@,;<>".]+(\.[^\s@,;<>".]+)+$/;

/** Whether a text is a full email address, by the rule rasp-api checks it with. */
export const isFullAddress = (text: string) => FULL_ADDRESS.test(text);

/** A full hour as the console writes it, e.g. "08:00". */
export const hourText = (hour: number) => `${String(hour).padStart(2, '0')}:00`;

/**
 * A day of the week in the account's language.
 *
 * @param weekday - The day, Monday being 0.
 * @returns Its name.
 */
export const weekdayName = (weekday: number) =>
  /* 1 January 2024 was a Monday. */
  getIntl().formatDate(Date.UTC(2024, 0, 1 + weekday), { weekday: 'long', timeZone: 'UTC' });

/**
 * When a report covers a new period, e.g. "Weekly, Monday, 08:00".
 *
 * @param schedule - The report's schedule.
 * @returns It, in its own time zone.
 */
export function scheduleText({
  cadence,
  weekday,
  monthDay,
  hour,
}: Pick<ApiRaspReportRequest, 'cadence' | 'weekday' | 'monthDay' | 'hour'>) {
  const time = hourText(hour);

  if (cadence === 'weekly') {
    return akMT('rasp.reports.scheduleText.weekly', { day: weekdayName(weekday), time });
  }

  return cadence === 'monthly'
    ? akMT('rasp.reports.scheduleText.monthly', {
        day: akMT(`rasp.reports.monthDay.${monthDay}`),
        time,
      })
    : akMT('rasp.reports.scheduleText.daily', { time });
}

/**
 * The days a period covers, e.g. "9 – 15 Nov".
 *
 * @param first - The first day.
 * @param last - The last day, part of the period.
 * @returns Them, with a month once when they share it.
 */
export function daysText(first: string, last: string) {
  const from = dayjs(first);
  const to = dayjs(last);

  if (from.isSame(to, 'day')) {
    return to.format('D MMM');
  }

  return `${from.format(from.isSame(to, 'month') ? 'D' : 'D MMM')} – ${to.format('D MMM')}`;
}

/**
 * What a bar of a report's chart covers: three hours of a day, a day of a
 * week, or seven days of a month, always in the report's time zone.
 *
 * @param period - The period the chart is about.
 * @param bucket - The bar.
 * @param at - Which bar it is, from 0.
 * @returns The label below the axis, and the exact span.
 */
export function describeReportBar(
  { cadence, timezone, firstDay, lastDay }: ApiRaspReportPeriod,
  { start }: ApiRaspThreatBucket,
  at: number
) {
  if (cadence === 'daily') {
    const time = new Intl.DateTimeFormat('en-GB', {
      timeZone: timezone,
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(start));

    return { label: time, span: `${daysText(firstDay, firstDay)} ${time}` };
  }

  const length = cadence === 'weekly' ? 1 : 7;
  const from = dayjs(firstDay).add(at * length, 'day');
  const to = from.add(length - 1, 'day');
  const end = to.isAfter(dayjs(lastDay)) ? lastDay : to.format('YYYY-MM-DD');

  return { label: from.format('D MMM'), span: daysText(from.format('YYYY-MM-DD'), end) };
}

/**
 * Adds what was typed or pasted to the addresses, each once whatever its case.
 *
 * @param recipients - The addresses there already.
 * @param text - One or more, split on spaces, commas and semicolons.
 * @returns All of them.
 */
export function addRecipients(recipients: string[], text: string) {
  const all = [...recipients];

  for (const address of text.split(/[\s,;]+/).filter(Boolean)) {
    if (!all.some((known) => known.toLowerCase() === address.toLowerCase())) {
      all.push(address);
    }
  }

  return all;
}
