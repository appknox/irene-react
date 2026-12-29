import { useMutation, useQuery } from '@tanstack/react-query';

import {
  DastAutomationService,
  type ApiDsAutomatedDevicePreference,
} from '@irene/api/services/dast-automation';

import {
  AkSelect,
  AkSelectContent,
  AkSelectItem,
  AkSelectTrigger,
  AkSelectValue,
} from '@irene/ui/ak-select';

import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';
import { AkDivider } from '@irene/ui/ak-divider';
import { AkRadio, AkRadioGroup } from '@irene/ui/ak-radio';
import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { AkTypography } from '@irene/ui/ak-typography';
import { akNotify } from '@irene/ui/notify';

import {
  ANY_VERSION,
  ANY_VERSION_SELECT_VALUE,
  DEVICE_SELECTIONS,
  getDeviceSelectionLabel,
  getDeviceTypeLabel,
} from '@/features/projects/pages/project-settings/dast-automation/utils/device-preferences';

import {
  availableDevicesOptions,
  devicePreferenceOptions,
} from '@/features/projects/queries/dast-automation';

const DEVICE_TYPES = [
  ENUMS.DS_DEVICE_TYPE.NO_PREFERENCE,
  ENUMS.DS_DEVICE_TYPE.PHONE_REQUIRED,
  ENUMS.DS_DEVICE_TYPE.TABLET_REQUIRED,
];

interface DevicePreferencesProps {
  projectId: number | string;
  profileId: number | string;
}

/**
 * Which device a scheduled scan of this project asks for.
 *
 * The criteria below the choice are drawn only while the choice is to filter,
 * because they say nothing about a scan that takes whatever device is free.
 *
 * @param props.projectId - The project whose devices the minimum version is chosen from.
 * @param props.profileId - The project's active profile, which the preference is stored against.
 */
export function DevicePreferences({ projectId, profileId }: Readonly<DevicePreferencesProps>) {
  const {
    data: preference,
    isPending,
    refetch: reloadPreference,
  } = useQuery(devicePreferenceOptions(profileId));

  const { data: devices } = useQuery(availableDevicesOptions(projectId));
  const versions = [ANY_VERSION, ...new Set((devices?.items ?? []).map((d) => d.platform_version))];

  const save = useMutation({
    mutationFn: (next: ApiDsAutomatedDevicePreference) =>
      DastAutomationService.updateDevicePreference(profileId, next),

    onSuccess: () => {
      akNotify.success(akMT('savedPreferences'));
      void reloadPreference();
    },
    onError: () => akNotify.error(akMT('failedToUpdateDsAutomatedDevicePref')),
  });

  if (isPending || preference === undefined) {
    return <AkSkeleton variant="rectangular" width="345px" height="32px" />;
  }

  const filters =
    preference.ds_automated_device_selection ===
    ENUMS.DS_AUTOMATED_DEVICE_SELECTION.FILTER_CRITERIA;

  return (
    <div className="flex w-full flex-col" data-test-dast-automation-device-preferences>
      <AkTypography fontWeight="bold" gutterBottom>
        {akMT('devicePreferences')}
      </AkTypography>

      <AkTypography variant="body2" color="textSecondary" gutterBottom>
        {akMT('dastAutomation.devicePreferencesDesc')}
      </AkTypography>

      <AkSelect
        value={String(preference.ds_automated_device_selection)}
        disabled={save.isPending}
        onValueChange={(next) =>
          save.mutate({ ...preference, ds_automated_device_selection: Number(next) })
        }
      >
        <AkSelectTrigger
          className="mt-2 max-w-100 min-w-86.25"
          data-test-dast-automation-device-selection
        >
          <AkSelectValue placeholder={akMT('selectDevicePref')} />
        </AkSelectTrigger>

        <AkSelectContent>
          {DEVICE_SELECTIONS.map((selection) => (
            <AkSelectItem key={selection} value={String(selection)}>
              {getDeviceSelectionLabel(selection)}
            </AkSelectItem>
          ))}
        </AkSelectContent>
      </AkSelect>

      {filters && (
        <div
          className="
            mt-4.5 flex w-full max-w-150 flex-col gap-2 rounded-xs border border-border py-2
          "
          data-test-dast-automation-device-criteria
        >
          <div className="flex w-full items-center pl-3.5">
            <AkTypography className="w-1/3">{akMT('deviceType')}</AkTypography>

            <AkRadioGroup
              className="flex gap-3.5"
              value={String(preference.ds_automated_device_type)}
              disabled={save.isPending}
              aria-label={akMT('deviceType')}
              onValueChange={(next) =>
                save.mutate({ ...preference, ds_automated_device_type: Number(next) })
              }
            >
              {DEVICE_TYPES.map((type) => (
                <label key={type} className="flex w-fit items-center gap-1.5">
                  <AkRadio value={String(type)} />

                  <AkTypography tag="span">{getDeviceTypeLabel(type)}</AkTypography>
                </label>
              ))}
            </AkRadioGroup>
          </div>

          <AkDivider color="dark" />

          <div className="flex w-full items-center pl-3.5">
            <AkTypography className="w-1/3">{akMT('minOSVersion')}</AkTypography>

            <AkSelect
              value={preference.ds_automated_platform_version_min || ANY_VERSION_SELECT_VALUE}
              disabled={save.isPending}
              onValueChange={(next) =>
                save.mutate({
                  ...preference,
                  ds_automated_platform_version_min: next === ANY_VERSION_SELECT_VALUE ? '' : next,
                })
              }
            >
              <AkSelectTrigger className="w-32.5" data-test-dast-automation-min-os-version>
                <AkSelectValue placeholder={akMT('selectMinOsVersion')} />
              </AkSelectTrigger>

              <AkSelectContent>
                {versions.map((version) => (
                  <AkSelectItem
                    key={version}
                    value={version === ANY_VERSION ? ANY_VERSION_SELECT_VALUE : version}
                  >
                    {version === ANY_VERSION ? akMT('anyVersion') : version}
                  </AkSelectItem>
                ))}
              </AkSelectContent>
            </AkSelect>
          </div>
        </div>
      )}
    </div>
  );
}
