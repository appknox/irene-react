import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';

import { PrivacyService } from '@irene/api/services/privacy';
import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkCheckbox } from '@irene/ui/ak-checkbox';
import { AkChip } from '@irene/ui/ak-chip';
import { AkDivider } from '@irene/ui/ak-divider';
import { AkInput } from '@irene/ui/ak-input';
import { AkToggle } from '@irene/ui/ak-toggle';
import { AkTypography } from '@irene/ui/ak-typography';
import { akNotify } from '@irene/ui/notify';

import { privacyKeys, privacyPiiSettingsOptions } from '@/queries/privacy';

import {
  piiSettingLabel,
  setDraftList,
  toggleDraftSetting,
  type PrivacySettingsDraft,
} from '../utils/settings-helpers';

import {
  SettingsFieldSkeleton,
  SettingsOptionListSkeleton,
  SettingsToggleSkeleton,
} from './settings-skeletons';

import { SettingsFooter } from './settings-footer';

interface PiiSettingsProps {
  draft: PrivacySettingsDraft;
  onDraftChange: (draft: PrivacySettingsDraft) => void;
  onClose: () => void;
}

/**
 * What the organization counts as personally identifiable information.
 *
 * The switches and the patterns are held as a draft until saved, so a reader
 * can change several things and send them together — and so leaving the tab
 * with a change pending can be objected to.
 *
 * @param props.draft - The changes made here and not yet saved.
 * @param props.onDraftChange - Reports the draft, which the panel holding the tabs watches.
 * @param props.onClose - Closes the panel, which is what cancelling nothing does.
 */
export function PiiSettings({ draft, onDraftChange, onClose }: Readonly<PiiSettingsProps>) {
  const queryClient = useQueryClient();
  const { data: settings, isPending } = useQuery(privacyPiiSettingsOptions());

  const [pattern, setPattern] = useState('');

  const savedRegex = useMemo(() => settings?.custom_regex ?? [], [settings]);

  /* The draft holds the patterns once they change, so there is no second copy to keep in step. */
  const customRegex = (draft['pii_custom_regex'] as string[] | undefined) ?? savedRegex;

  /* The toggle reads "show", while the server stores "mask": one is the other's opposite. */
  const isMasked = (draft['mask_pii'] as boolean | undefined) ?? settings?.mask_pii ?? false;

  const piiSettings = useMemo(() => {
    const named = (settings?.pii_settings ?? []).map((setting) => ({
      ...setting,
      ...piiSettingLabel(setting),
    }));

    /* The ones recognised the world over come first, the country-specific ones after. */
    return named.sort((a, b) => Number(b.isGlobal) - Number(a.isGlobal));
  }, [settings]);

  const save = useMutation({
    mutationFn: () => PrivacyService.savePiiSettings(settings?.id ?? '', draft),

    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: privacyKeys.piiSettings() });
      onDraftChange({});
      akNotify.success(akMT('successfullySaved'));
    },

    onError: () => akNotify.error(akMT('pleaseTryAgain')),
  });

  const addPattern = () => {
    const value = pattern.trim();

    if (!value) {
      return;
    }

    if (customRegex.includes(value)) {
      akNotify.error(akMT('privacyModule.patternAlreadyExists'));

      return;
    }

    setPattern('');
    onDraftChange(setDraftList(draft, 'pii_custom_regex', [...customRegex, value], savedRegex));
  };

  const removePattern = (index: number) => {
    const next = customRegex.filter((_item, at) => at !== index);

    onDraftChange(setDraftList(draft, 'pii_custom_regex', next, savedRegex));
  };

  /* With nothing to drop, cancelling is a way out of the panel rather than a no-op. */
  const cancel = () => {
    if (Object.keys(draft).length === 0) {
      onClose();

      return;
    }

    setPattern('');
    onDraftChange({});
  };

  return (
    <div className="flex min-h-0 flex-auto flex-col justify-between">
      <div className="flex flex-auto flex-col overflow-y-auto p-4">
        <div className="flex flex-col">
          <div className="flex items-center justify-between">
            <AkTypography variant="h6" data-test-privacy-settings-pii-visibility-header>
              {akMT('privacyModule.piiVisibility')}
            </AkTypography>

            {isPending ? (
              <SettingsToggleSkeleton />
            ) : (
              <AkToggle
                size="small"
                checked={!isMasked}
                onCheckedChange={(checked) =>
                  onDraftChange(toggleDraftSetting(draft, 'mask_pii', !checked))
                }
                aria-label={akMT('privacyModule.piiVisibility')}
                data-test-privacy-settings-pii-visibility-toggle
              />
            )}
          </div>

          <AkTypography variant="body2" color="textSecondary">
            {akMT('privacyModule.piiVisibilityDesc')}
          </AkTypography>
        </div>

        <AkDivider color="dark" className="my-3.5" />

        <div className="flex flex-col">
          <AkTypography
            variant="h6"
            className="mb-1.75"
            data-test-privacy-settings-pii-pattern-header
          >
            {akMT('privacyModule.addPiiPattern')}
          </AkTypography>

          <AkTypography variant="body2" color="textSecondary">
            {akMT('privacyModule.enterPattern')}
          </AkTypography>

          <AkTypography variant="body2" color="textSecondary">
            {akMT('privacyModule.exampleRegex')}
          </AkTypography>

          {isPending ? (
            <SettingsFieldSkeleton />
          ) : (
            <div className="flex w-full items-center py-3.5">
              <AkInput
                value={pattern}
                onChange={(event) => setPattern(event.target.value)}
                placeholder={akMT('privacyModule.enterPatternPlaceholder')}
                aria-label={akMT('privacyModule.addPiiPattern')}
                data-test-privacy-settings-pii-pattern-input
              />

              <AkButton
                onClick={addPattern}
                className="ml-3.5"
                data-test-privacy-settings-pii-pattern-add
              >
                {akMT('add')}
              </AkButton>
            </div>
          )}

          <div className="flex flex-wrap gap-3.5">
            {customRegex.map((regex, index) => (
              <AkChip
                key={regex}
                variant="outlined"
                label={regex}
                onDelete={() => removePattern(index)}
                data-test-privacy-settings-pii-pattern-chip
              />
            ))}
          </div>
        </div>

        <AkDivider color="dark" className="my-3.5" />

        <div className="flex flex-col">
          <AkTypography
            variant="h6"
            className="mb-1.75"
            data-test-privacy-settings-pii-types-header
          >
            {akMT('privacyModule.defaultPiiDetected')}
          </AkTypography>

          {isPending ? (
            <SettingsOptionListSkeleton />
          ) : (
            piiSettings.map((setting) => (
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
                  data-test-privacy-settings-pii-type-checkbox
                />

                <AkTypography>{setting.label}</AkTypography>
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
