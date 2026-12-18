import { akMT } from '@irene/translations/intl';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiRaspProfileRow, ApiRaspProtectionMode } from '@irene/api/services/rasp';

import { RaspKeyValues } from '@/features/rasp/components/rasp-key-values';
import { RaspPanel, RaspPanelBody } from '@/features/rasp/components/rasp-panel';
import { megabytesOf } from '@/features/rasp/pages/protect/utils';

/** Props for `RaspProtectReviewStep`. */
interface RaspProtectReviewStepProps {
  file: File | null;
  appId: string;
  mode: ApiRaspProtectionMode;
  profile?: ApiRaspProfileRow;
}

/**
 * The third step: what the build will be, read back before it starts.
 *
 * @param props.file - The binary.
 * @param props.appId - The app it is a build of.
 * @param props.mode - The protection mode pinned to it.
 * @param props.profile - The profile whose revision it records, if any.
 */
export function RaspProtectReviewStep({
  file,
  appId,
  mode,
  profile,
}: Readonly<RaspProtectReviewStepProps>) {
  const none = akMT('rasp.common.none');

  return (
    <RaspPanel title={akMT('rasp.apps.protect.reviewTitle')}>
      <RaspPanelBody>
        <RaspKeyValues
          rows={[
            { id: 'binary', label: akMT('rasp.apps.protect.binary'), value: file?.name ?? none },
            { id: 'app', label: akMT('rasp.apps.protect.app'), value: appId },
            {
              id: 'mode',
              label: akMT('rasp.apps.protect.mode'),
              value:
                mode === 'monitor'
                  ? akMT('rasp.apps.protect.monitorSummary')
                  : akMT('rasp.apps.protect.protectiveSummary'),
            },
            {
              id: 'profile',
              label: akMT('rasp.apps.protect.profile'),
              value: profile?.name ?? akMT('rasp.apps.protect.noProfileSummary'),
            },
            {
              id: 'revision',
              label: akMT('rasp.apps.protect.revision'),
              value: profile?.revision ?? none,
            },
            {
              id: 'size',
              label: akMT('rasp.apps.protect.size'),
              value: file ? akMT('rasp.apps.protect.megabytes', { size: megabytesOf(file) }) : none,
            },
          ]}
        />

        <AkTypography variant="body2" color="textSecondary">
          {akMT('rasp.apps.protect.idempotencyNote')}
        </AkTypography>
      </RaspPanelBody>
    </RaspPanel>
  );
}
