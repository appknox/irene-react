import { useId } from 'react';

import { RASP_THREAT_SEVERITIES, type ApiRaspIntegrationFilters } from '@irene/api/services/rasp';
import { akMT } from '@irene/translations/intl';
import { AkLabel } from '@irene/ui/ak-label';
import { AkToggle } from '@irene/ui/ak-toggle';
import { AkTypography } from '@irene/ui/ak-typography';

import { AppsChoice } from '@/features/rasp/pages/reports/components/apps-choice';
import { Choice } from '@/features/rasp/pages/reports/components/choice';

/** Props for `FilterFields`. */
interface FilterFieldsProps {
  filters: ApiRaspIntegrationFilters;
  initialApps: string[];
  onChange: (next: Partial<ApiRaspIntegrationFilters>) => void;
}

/**
 * Which detections an integration gets, and whether they name the user and
 * the phone.
 *
 * @param props.filters - What is chosen.
 * @param props.initialApps - The apps chosen at first.
 * @param props.onChange - Called with what changes.
 */
export function FilterFields({ filters, initialApps, onChange }: Readonly<FilterFieldsProps>) {
  const id = useId();

  return (
    <>
      <AkTypography variant="body2" color="textSecondary">
        {akMT('rasp.integrations.form.whatIsSent')}
      </AkTypography>

      <AppsChoice
        appIds={filters.appIds}
        initial={initialApps}
        onChange={(appIds) => onChange({ appIds })}
      />

      <Choice
        label={akMT('rasp.integrations.form.severity')}
        value={filters.minSeverity}
        options={[...RASP_THREAT_SEVERITIES].reverse().map((severity) => ({
          value: severity,
          label: akMT(`rasp.integrations.severity.${severity}`),
        }))}
        onChange={(value) => {
          const minSeverity = RASP_THREAT_SEVERITIES.find((severity) => severity === value);

          onChange({ minSeverity });
        }}
      />

      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <AkLabel htmlFor={id} size="small">
            {akMT('rasp.integrations.form.includeIds')}
          </AkLabel>

          <AkTypography id={`${id}-hint`} variant="body2" color="textSecondary">
            {akMT('rasp.integrations.form.includeIdsHint')}
          </AkTypography>
        </div>

        <AkToggle
          id={id}
          aria-describedby={`${id}-hint`}
          checked={filters.includeIds}
          onCheckedChange={(includeIds) => onChange({ includeIds })}
        />
      </div>
    </>
  );
}
