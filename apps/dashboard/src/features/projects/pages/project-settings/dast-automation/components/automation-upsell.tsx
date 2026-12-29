import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';

import { DastAutomationService } from '@irene/api/services/dast-automation';
import { getApiErrorMessage } from '@irene/api/utils/errors';
import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkTypography } from '@irene/ui/ak-typography';
import { akNotify } from '@irene/ui/notify';
import DastAutomationUpselling from '@irene/ui/svgs/dast-automation-upselling.svg?react';
import ThumbsUp from '@irene/ui/svgs/thumbs-up-icon.svg?react';
import { readStoredValue, writeStoredValue } from '@irene/utils/local-storage';

/** Where the request is remembered, so the tile stays thanked after a reload. */
const AUTOMATED_DAST_REQUEST_KEY = 'irene:automatedDastRequest';

/**
 * What an organization without scheduled dynamic scans is shown in place of them.
 *
 * The request is remembered in the browser rather than read back from the
 * server, which holds no record this screen can see.
 */
export function AutomationUpsell() {
  const [hasRequested, setHasRequested] = useState(
    () => readStoredValue(AUTOMATED_DAST_REQUEST_KEY) === 'true'
  );

  const requestAutomatedDast = useMutation({
    mutationFn: () => DastAutomationService.requestAutomatedDast(),

    onSuccess: () => {
      writeStoredValue(AUTOMATED_DAST_REQUEST_KEY, 'true');
      setHasRequested(true);
    },

    onError: (error) => akNotify.error(getApiErrorMessage(error) ?? akMT('pleaseTryAgain')),
  });

  if (hasRequested) {
    return (
      <div
        className="flex w-full flex-col items-center rounded-sm border border-border px-5.25 py-8.5"
        data-test-dast-automation-upsell-asked
      >
        <ThumbsUp aria-hidden="true" />

        <AkTypography align="center" className="max-w-125 pt-5.25 pb-1.75">
          {akMT('upsellingDastAutomationWhenClicked')}
        </AkTypography>

        <AkTypography variant="subtitle1" align="center" className="pt-1.75 pb-3.5">
          {akMT('upsellingDastAutomationWillBeContacted')}
        </AkTypography>
      </div>
    );
  }

  return (
    <div
      className="flex w-full flex-col items-center rounded-sm border border-border px-5.25 py-8.5"
      data-test-dast-automation-upsell
    >
      <DastAutomationUpselling aria-hidden="true" />

      <AkTypography
        variant="body2"
        align="center"
        color="textSecondary"
        className="max-w-125 pt-5.25 pb-3.5"
      >
        {akMT('upsellingDastAutomation')}
      </AkTypography>

      <AkButton
        loading={requestAutomatedDast.isPending}
        disabled={requestAutomatedDast.isPending}
        onClick={() => requestAutomatedDast.mutate()}
        data-test-dast-automation-upsell-button
      >
        {akMT('imInterested')}
      </AkButton>
    </div>
  );
}
