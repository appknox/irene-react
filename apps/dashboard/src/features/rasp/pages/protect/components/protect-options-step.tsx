import type { ReactNode } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkRadio, AkRadioGroup } from '@irene/ui/ak-radio';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiRaspProfileRow, ApiRaspProtectionMode } from '@irene/api/services/rasp';

import { RaspPanel, RaspPanelBody } from '@/features/rasp/components/rasp-panel';
import { NO_PROFILE } from '@/features/rasp/pages/protect/utils';

/**
 * One choice of a radio group: the button, its name and what it does.
 *
 * @param props.value - The value it chooses.
 * @param props.title - Its name.
 * @param props.description - What choosing it does.
 */
function Choice({
  value,
  title,
  description,
}: Readonly<{ value: string; title: ReactNode; description: ReactNode }>) {
  const id = `rasp-protect-choice-${value}`;

  return (
    <label
      htmlFor={id}
      className="
        flex cursor-pointer items-start gap-3 rounded-sm border border-border p-3
        has-data-[state=checked]:border-primary
      "
    >
      <AkRadio id={id} value={value} className="mt-0.5" />

      <span className="flex flex-col">
        <AkTypography tag="span" variant="body2" fontWeight="bold">
          {title}
        </AkTypography>

        <AkTypography tag="span" variant="body2" color="textSecondary">
          {description}
        </AkTypography>
      </span>
    </label>
  );
}

/** Props for `RaspProtectOptionsStep`. */
interface RaspProtectOptionsStepProps {
  mode: ApiRaspProtectionMode;
  profileId: string;
  profiles: ApiRaspProfileRow[];
  onMode: (mode: ApiRaspProtectionMode) => void;
  onProfileId: (profileId: string) => void;
}

/**
 * The second step: the protection mode pinned to the build, and an optional
 * profile revision recorded with it. Published runtime policy stays a separate
 * control; nothing here changes what devices already run.
 *
 * @param props.mode - The chosen mode.
 * @param props.profileId - The chosen profile, `NO_PROFILE` for none.
 * @param props.profiles - The profiles a build can pin.
 * @param props.onMode - Called with the mode chosen.
 * @param props.onProfileId - Called with the profile chosen.
 */
export function RaspProtectOptionsStep({
  mode,
  profileId,
  profiles,
  onMode,
  onProfileId,
}: Readonly<RaspProtectOptionsStepProps>) {
  return (
    <div className="flex flex-col gap-4">
      <RaspPanel title={akMT('rasp.apps.protect.modeTitle')}>
        <RaspPanelBody>
          <AkRadioGroup
            value={mode}
            onValueChange={(value) => onMode(value === 'protective' ? 'protective' : 'monitor')}
            aria-label={akMT('rasp.apps.protect.modeTitle')}
            className="flex-col items-stretch"
          >
            <Choice
              value="monitor"
              title={akMT('rasp.apps.protect.monitor')}
              description={akMT('rasp.apps.protect.monitorHint')}
            />

            <Choice
              value="protective"
              title={akMT('rasp.apps.protect.protective')}
              description={akMT('rasp.apps.protect.protectiveHint')}
            />
          </AkRadioGroup>

          <AkTypography variant="body2" color="textSecondary">
            {akMT('rasp.apps.protect.modeNote')}
          </AkTypography>
        </RaspPanelBody>
      </RaspPanel>

      <RaspPanel title={akMT('rasp.apps.protect.profileTitle')} note={akMT('rasp.common.optional')}>
        <RaspPanelBody>
          <AkTypography variant="body2" color="textSecondary">
            {akMT('rasp.apps.protect.profileNote')}
          </AkTypography>

          <AkRadioGroup
            value={profileId}
            onValueChange={onProfileId}
            aria-label={akMT('rasp.apps.protect.profileTitle')}
            className="flex-col items-stretch"
          >
            <Choice
              value={NO_PROFILE}
              title={akMT('rasp.apps.protect.noProfile')}
              description={akMT('rasp.apps.protect.noProfileHint')}
            />

            {profiles.map((profile) => (
              <Choice
                key={profile.id}
                value={profile.id}
                title={profile.name}
                description={
                  profile.revision
                    ? akMT('rasp.apps.protect.profileRevision', {
                        description: profile.description,
                        revision: profile.revision,
                      })
                    : profile.description
                }
              />
            ))}
          </AkRadioGroup>
        </RaspPanelBody>
      </RaspPanel>
    </div>
  );
}
