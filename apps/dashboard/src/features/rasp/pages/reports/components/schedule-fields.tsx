import { useId } from 'react';

import {
  RASP_REPORT_CADENCES,
  RASP_REPORT_MONTH_DAYS,
  type ApiRaspReportRequest,
} from '@irene/api/services/rasp';

import { akMT } from '@irene/translations/intl';
import { AkLabel } from '@irene/ui/ak-label';
import { AkRadio, AkRadioGroup } from '@irene/ui/ak-radio';

import { hourText, weekdayName } from '../utils';
import { Choice } from './choice';

/** Daily, weekly or monthly, with the day that goes with it, and the hour. */
export function ScheduleFields({
  report,
  onChange,
}: Readonly<{
  report: ApiRaspReportRequest;
  onChange: (change: Partial<ApiRaspReportRequest>) => void;
}>) {
  const frequencyId = useId();

  return (
    <>
      <div className="flex flex-col gap-2">
        <AkLabel id={frequencyId} size="small">
          {akMT('rasp.reports.form.frequency')}
        </AkLabel>

        <AkRadioGroup
          value={report.cadence}
          aria-labelledby={frequencyId}
          onValueChange={(value) => {
            const cadence = RASP_REPORT_CADENCES.find((option) => option === value);

            if (cadence) {
              onChange({ cadence });
            }
          }}
        >
          {RASP_REPORT_CADENCES.map((cadence) => (
            <label key={cadence} className="flex cursor-pointer items-center gap-2">
              <AkRadio value={cadence} />
              {akMT(`rasp.reports.cadence.${cadence}`)}
            </label>
          ))}
        </AkRadioGroup>
      </div>

      <div className="grid auto-cols-fr grid-flow-col gap-4">
        {report.cadence === 'weekly' && (
          <Choice
            label={akMT('rasp.reports.form.day')}
            value={String(report.weekday)}
            options={Array.from({ length: 7 }, (_, weekday) => ({
              value: String(weekday),
              label: weekdayName(weekday),
            }))}
            onChange={(value) => onChange({ weekday: Number(value) })}
          />
        )}

        {report.cadence === 'monthly' && (
          <Choice
            label={akMT('rasp.reports.form.monthDay')}
            value={report.monthDay}
            options={RASP_REPORT_MONTH_DAYS.map((monthDay) => ({
              value: monthDay,
              label: akMT(`rasp.reports.monthDay.${monthDay}`),
            }))}
            onChange={(value) => {
              const monthDay = RASP_REPORT_MONTH_DAYS.find((option) => option === value);

              if (monthDay) {
                onChange({ monthDay });
              }
            }}
          />
        )}

        <Choice
          label={akMT('rasp.reports.form.time', { zone: report.timezone })}
          value={String(report.hour)}
          options={Array.from({ length: 24 }, (_, hour) => ({
            value: String(hour),
            label: hourText(hour),
          }))}
          onChange={(value) => onChange({ hour: Number(value) })}
        />
      </div>
    </>
  );
}
