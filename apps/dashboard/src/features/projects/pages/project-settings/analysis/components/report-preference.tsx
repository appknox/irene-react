import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { ProfileService, type ApiReportScanPreference } from '@irene/api/services/profile';
import { getApiErrorMessage } from '@irene/api/utils/errors';
import { akMT } from '@irene/translations/intl';
import { AkCheckbox } from '@irene/ui/ak-checkbox';
import { AkSpinner } from '@irene/ui/ak-spinner';
import { AkTypography } from '@irene/ui/ak-typography';
import { akNotify } from '@irene/ui/notify';

import { profileOptions } from '@/features/projects/queries/project-settings';
import { useOrganization } from '@/hooks/use-organization';

type ScanField = keyof ApiReportScanPreference;

interface ReportPreferenceProps {
  profileId: number | string;
  isManualScanAvailable: boolean;
}

/**
 * Which scan types a generated report covers.
 *
 * The endpoint takes the whole set, so a tick sends the other three as they
 * stand. Manual is offered only where the project may be scanned by hand, and
 * the KnoxIQ review line only where the organization holds KnoxIQ.
 *
 * @param props.profileId - The project's active profile, which the answers are stored against.
 * @param props.isManualScanAvailable - Whether this project may be scanned by hand.
 */
export function ReportPreference({
  profileId,
  isManualScanAvailable,
}: Readonly<ReportPreferenceProps>) {
  const organization = useOrganization();
  const [savingScanField, setSavingScanField] = useState<ScanField | null>(null);
  const { data: profile, refetch: reloadProfile } = useQuery(profileOptions(profileId));

  const preference = profile?.report_preference;

  const saveReportPreference = useMutation({
    mutationFn: ({ field, checked }: { field: ScanField; checked: boolean }) =>
      ProfileService.updateReportPreference(profileId, {
        show_dynamic_scan: preference?.show_dynamic_scan === true,
        show_api_scan: preference?.show_api_scan === true,
        show_manual_scan: preference?.show_manual_scan === true,
        show_needs_review_analyses: preference?.show_needs_review_analyses === true,
        [field]: checked,
      }),
    onSuccess: () => reloadProfile(),
    onError: (error) => akNotify.error(getApiErrorMessage(error) ?? akMT('pleaseTryAgain')),
    onSettled: () => setSavingScanField(null),
  });

  const scanOptions: Array<{ field: ScanField; label: string; hidden: boolean }> = [
    { field: 'show_dynamic_scan', label: akMT('dynamicScan'), hidden: false },
    { field: 'show_api_scan', label: akMT('apiScan'), hidden: false },
    { field: 'show_manual_scan', label: akMT('manualScan'), hidden: !isManualScanAvailable },
    {
      field: 'show_needs_review_analyses',
      label: akMT('knoxIq.needsReviewAnalyses'),
      hidden: !organization.aiFeatures().knoxiq,
    },
  ];

  return (
    <div className="flex flex-col" data-test-report-preference>
      <div className="flex flex-col">
        <AkTypography tag="h3" variant="h5">
          {akMT('reportPreferences')}
        </AkTypography>

        <AkTypography className="mt-1.75" variant="body2" color="textSecondary">
          {akMT('reportPreferencesChooseTypes')}
        </AkTypography>
      </div>

      <div className="mt-3.5 -ml-1.5 flex flex-col">
        {scanOptions
          .filter((option) => !option.hidden)
          .map((option) => (
            <div key={option.field} className="flex items-center">
              <label className="flex w-fit items-center gap-1.5">
                <AkCheckbox
                  checked={preference?.[option.field] === true}
                  disabled={preference === undefined || savingScanField !== null}
                  onCheckedChange={(checked) => {
                    setSavingScanField(option.field);
                    saveReportPreference.mutate({ field: option.field, checked: checked === true });
                  }}
                  data-test-report-preference-input={option.label}
                />

                <AkTypography tag="span">{option.label}</AkTypography>
              </label>

              {savingScanField === option.field && <AkSpinner className="ml-1 size-3.5" />}
            </div>
          ))}
      </div>
    </div>
  );
}
