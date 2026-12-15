import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';

import { PrivacyService } from '@irene/api/services/privacy';
import { akMT } from '@irene/translations/intl';
import { AkCheckbox } from '@irene/ui/ak-checkbox';
import { AkChip } from '@irene/ui/ak-chip';
import { AkDivider } from '@irene/ui/ak-divider';
import { AkTypography } from '@irene/ui/ak-typography';
import { akNotify } from '@irene/ui/notify';

import { privacyGeoSettingsOptions, privacyKeys } from '@/queries/privacy';
import { worldCountriesOptions } from '@/queries/world';

import {
  geoSettingCountryCode,
  setDraftList,
  toggleDraftSetting,
  type PrivacySettingsDraft,
} from '../utils/settings-helpers';

import { CountryAutocomplete } from './country-autocomplete';
import { SettingsFooter } from './settings-footer';
import { SettingsFieldSkeleton, SettingsOptionListSkeleton } from './settings-skeletons';

interface ServerLocationSettingsProps {
  draft: PrivacySettingsDraft;
  onDraftChange: (draft: PrivacySettingsDraft) => void;
  onClose: () => void;
}

/**
 * Which server locations the organization treats as a concern.
 *
 * The countries already flagged by default are kept out of the search, so the
 * same country cannot be added twice under two headings.
 *
 * @param props.draft - The changes made here and not yet saved.
 * @param props.onDraftChange - Reports the draft, which the panel holding the tabs watches.
 * @param props.onClose - Closes the panel, which is what cancelling nothing does.
 */
export function ServerLocationSettings({
  draft,
  onDraftChange,
  onClose,
}: Readonly<ServerLocationSettingsProps>) {
  const queryClient = useQueryClient();
  const { data: settings, isPending: isSettingsPending } = useQuery(privacyGeoSettingsOptions());
  const { data: countries, isPending: isCountriesPending } = useQuery(worldCountriesOptions());

  /* Both are needed to name a country and to know which are already taken. */
  const isPending = isSettingsPending || isCountriesPending;

  const [search, setSearch] = useState('');

  const savedCountries = useMemo(() => settings?.custom_countries ?? [], [settings]);

  /* The draft holds the countries once they change, so there is no second copy to keep in step. */
  const customCountries = (draft['geo_custom_countries'] as string[] | undefined) ?? savedCountries;

  const geoSettings = useMemo(() => settings?.geo_settings ?? [], [settings]);

  const options = useMemo(() => {
    const excluded = new Set([...customCountries, ...geoSettings.map(geoSettingCountryCode)]);

    return Object.entries(countries ?? {})
      .filter(([code]) => !excluded.has(code))
      .map(([code, name]) => ({ code, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [countries, customCountries, geoSettings]);

  const save = useMutation({
    mutationFn: () => PrivacyService.saveGeoSettings(settings?.id ?? '', draft),

    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: privacyKeys.geoSettings() });
      onDraftChange({});
      akNotify.success(akMT('successfullySaved'));
    },

    onError: () => akNotify.error(akMT('pleaseTryAgain')),
  });

  const changeCountries = (next: string[]) =>
    onDraftChange(setDraftList(draft, 'geo_custom_countries', next, savedCountries));

  /* With nothing to drop, cancelling is a way out of the panel rather than a no-op. */
  const cancel = () => {
    if (Object.keys(draft).length === 0) {
      onClose();

      return;
    }

    /* What was typed and not yet chosen goes with the change, as it is part of it. */
    setSearch('');
    onDraftChange({});
  };

  return (
    <div className="flex min-h-0 flex-auto flex-col justify-between">
      <div className="flex flex-auto flex-col overflow-y-auto p-4">
        <div className="flex flex-col">
          <AkTypography
            variant="h6"
            className="mb-1.75"
            data-test-privacy-settings-countries-header
          >
            {akMT('privacyModule.additionalCountries')}
          </AkTypography>

          {isPending ? (
            <SettingsFieldSkeleton />
          ) : (
            <CountryAutocomplete
              query={search}
              onQueryChange={setSearch}
              options={options}
              onSelect={(code) => changeCountries([...customCountries, code])}
            />
          )}

          <div className="flex flex-wrap gap-3.5">
            {customCountries.map((code, index) => (
              <AkChip
                key={code}
                variant="outlined"
                label={countries?.[code] ?? code}
                onDelete={() =>
                  changeCountries(customCountries.filter((_item, at) => at !== index))
                }
                data-test-privacy-settings-country-chip
              />
            ))}
          </div>
        </div>

        <AkDivider color="dark" className="my-3.5" />

        <div className="flex flex-col">
          <AkTypography
            variant="h6"
            className="mb-1.75"
            data-test-privacy-settings-high-risk-header
          >
            {akMT('privacyModule.defaultHighRisk')}
          </AkTypography>

          {isPending ? (
            <SettingsOptionListSkeleton />
          ) : (
            geoSettings.map((setting) => (
              <label key={setting.settings_parameter} className="-ml-2 flex items-center">
                <AkCheckbox
                  checked={
                    (draft[setting.settings_parameter] as boolean | undefined) ?? setting.value
                  }
                  onCheckedChange={(checked) =>
                    onDraftChange(
                      toggleDraftSetting(draft, setting.settings_parameter, checked === true)
                    )
                  }
                  data-test-privacy-settings-high-risk-checkbox
                />

                <AkTypography data-test-privacy-settings-high-risk-country>
                  {countries?.[geoSettingCountryCode(setting)] ?? setting.settings_parameter}
                </AkTypography>
              </label>
            ))
          )}
        </div>
      </div>

      <SettingsFooter
        isSaving={save.isPending}
        isSaveDisabled={Object.keys(draft).length === 0}
        onSave={() => save.mutate()}
        onCancel={cancel}
      />
    </div>
  );
}
