import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { ProfileService, type ApiRegulatoryPreference } from '@irene/api/services/profile';
import { getApiErrorMessage } from '@irene/api/utils/errors';
import { akMT } from '@irene/translations/intl';
import { AkTypography } from '@irene/ui/ak-typography';
import { akNotify } from '@irene/ui/notify';

import { profileOptions } from '@/features/projects/queries/project-settings';

import { TriStateCheckbox } from './tri-state-checkbox';

/** One regulation, named short and long, in the order the tab lists them. */
interface RegulationOption {
  key: ApiRegulatoryPreference;
  label: string;
  title: string;
}

/*
  The regulations a project's reports may be built against, in the order the tab
  lists them. Built on each render, so the names follow the account's language.
*/
const regulationOptions = (): RegulationOption[] => [
  { key: 'pcidss', label: akMT('pcidss'), title: akMT('pcidssExpansion') },
  { key: 'hipaa', label: akMT('hipaa'), title: akMT('hipaaExpansion') },
  { key: 'gdpr', label: akMT('gdpr'), title: akMT('gdprExpansion') },
  { key: 'nist', label: akMT('nist'), title: akMT('nistExpansion') },
  { key: 'sama', label: akMT('sama'), title: akMT('samaExpansion') },
  { key: 'dora', label: akMT('dora'), title: akMT('doraExpansion') },
  { key: 'eucra', label: akMT('eucra'), title: akMT('eucraExpansion') },
  { key: 'popia', label: akMT('popia'), title: akMT('popiaExpansion') },
];

interface RegulatoryPreferenceProps {
  profileId: number | string;
}

/**
 * Which regulations this project's reports are built against.
 *
 * Each answer is either the project's own or the organization's. Ticking one
 * makes it the project's; the control on an outlined box hands it back.
 *
 * @param props.profileId - The project's active profile, which the answers are stored against.
 */
export function RegulatoryPreference({ profileId }: Readonly<RegulatoryPreferenceProps>) {
  const [savingRegulation, setSavingRegulation] = useState<ApiRegulatoryPreference | null>(null);
  const { data: profile, refetch: reloadProfile } = useQuery(profileOptions(profileId));

  const saveRegulation = useMutation({
    mutationFn: ({
      preference,
      value,
    }: {
      preference: ApiRegulatoryPreference;
      label: string;
      value: boolean;
    }) => ProfileService.setRegulatoryPreference(profileId, preference, value),

    onSuccess: async (_result, { label, value }) => {
      await reloadProfile();
      const infoMessage = `${label} ${akMT('preferenceSetTo')} ${value ? 'SHOW' : 'HIDE'}`;

      akNotify.info(infoMessage);
    },
    onError: (error) => akNotify.error(getApiErrorMessage(error) ?? akMT('pleaseTryAgain')),
    onSettled: () => setSavingRegulation(null),
  });

  const clearRegulation = useMutation({
    mutationFn: (preference: ApiRegulatoryPreference) =>
      ProfileService.unsetRegulatoryPreference(profileId, preference),

    onSuccess: async () => {
      await reloadProfile();
      akNotify.info(akMT('regulatoryPreferenceReset'));
    },

    onError: (error) => akNotify.error(getApiErrorMessage(error) ?? akMT('pleaseTryAgain')),
    onSettled: () => setSavingRegulation(null),
  });

  if (profile === undefined) {
    return null;
  }

  return (
    <div className="flex flex-col" data-test-regulatory-preferences>
      <div className="flex w-9/12 flex-col">
        <AkTypography tag="h3" variant="h5">
          {akMT('regulatoryPreferences')}
        </AkTypography>

        <AkTypography className="mt-1.75" variant="body2" color="textSecondary">
          {akMT('regulatoryPreferencesChooseForProfile')} {akMT('regulatoryPreferencesWarning')}
        </AkTypography>

        <AkTypography tag="em" className="mt-1.75" variant="body2" color="textSecondary">
          ({akMT('regulatoryPreferencesProfileNote')})
        </AkTypography>
      </div>

      <div className="mt-3.5 -ml-1.5 flex flex-col">
        {regulationOptions().map((option) => {
          const preference = profile.report_preference[`show_${option.key}`];

          return (
            <TriStateCheckbox
              key={option.key}
              label={option.label}
              title={option.title}
              checked={preference?.value === true}
              isOverridden={preference?.is_inherited === false}
              isSaving={savingRegulation === option.key}
              onToggle={(value) => {
                setSavingRegulation(option.key);
                saveRegulation.mutate({ preference: option.key, label: option.label, value });
              }}
              onReset={() => {
                setSavingRegulation(option.key);
                clearRegulation.mutate(option.key);
              }}
            />
          );
        })}
      </div>
    </div>
  );
}
