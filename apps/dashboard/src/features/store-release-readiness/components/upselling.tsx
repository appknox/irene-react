import { Fragment, useState } from 'react';

import { getApiErrorMessage, unlessRateLimited } from '@irene/api/utils/errors';
import { AkMessageTranslate } from '@irene/translations/ak-message-translate';
import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkDivider } from '@irene/ui/ak-divider';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkTypography } from '@irene/ui/ak-typography';
import { akNotify } from '@irene/ui/notify';
import StoreReleaseReadinessUpsellingImage from '@irene/ui/svgs/store-realease-readiness-upselling.svg?react';
import ThumbsUpIcon from '@irene/ui/svgs/thumbs-up-icon.svg?react';

import {
  hasRequestedStoreReleaseReadiness,
  rememberStoreReleaseReadinessRequest,
} from '@/features/store-release-readiness/utils/upsell-storage';

import { useRequestFeatureMutation } from '@/features/store-release-readiness/queries/store-release-readiness';

const FEATURE_IDS = [
  'storeReleaseReadiness.features.1',
  'storeReleaseReadiness.features.2',
  'storeReleaseReadiness.features.3',
] as const;

/**
 * What Store Release Readiness is, for an organization that has not bought it.
 *
 * The ask raises a ticket rather than changing anything, so there is nothing to
 * read back: the browser remembers it was made and the screen says so.
 */
export function Upselling() {
  const [hasAsked, setHasAsked] = useState(hasRequestedStoreReleaseReadiness);
  const requestFeature = useRequestFeatureMutation();

  const contactSupport = () =>
    requestFeature.mutate(undefined, {
      onSuccess: () => {
        rememberStoreReleaseReadinessRequest();
        setHasAsked(true);
      },

      /* A rate-limited refusal is left to the countdown, which already says so. */
      onError: unlessRateLimited((error) =>
        akNotify.error(getApiErrorMessage(error) ?? akMT('pleaseTryAgain'))
      ),
    });

  return (
    <div className="p-4" data-test-store-release-readiness-upselling>
      <div className="flex flex-col overflow-hidden rounded-sm border border-border bg-background">
        <div className="flex items-center justify-center bg-background-subtle py-6">
          <StoreReleaseReadinessUpsellingImage
            width={434}
            height={274}
            data-test-store-release-readiness-upselling-image
          />
        </div>

        <div className="flex flex-col gap-3 p-5">
          <AkTypography variant="h5" data-test-store-release-readiness-upselling-title>
            {akMT('storeReleaseReadiness.introducing')}
          </AkTypography>

          <AkTypography data-test-store-release-readiness-upselling-subtitle>
            {akMT('storeReleaseReadiness.overview')}
          </AkTypography>

          <AkDivider color="dark" />

          {FEATURE_IDS.map((id) => (
            <div
              key={id}
              className="flex items-center gap-2"
              data-test-store-release-readiness-upselling-feature
            >
              <AkIcon
                name="material-symbols:verified-user"
                className="size-4.5 shrink-0 text-success"
              />

              <AkTypography>{akMT(id)}</AkTypography>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-2 border-t border-divider px-5 py-4">
          {hasAsked ? (
            <Fragment>
              <ThumbsUpIcon
                className="size-6 shrink-0"
                data-test-store-release-readiness-upselling-thumbs-up
              />

              <AkTypography data-test-store-release-readiness-upselling-success>
                <AkMessageTranslate id="storeReleaseReadiness.contactMessage" />
              </AkTypography>
            </Fragment>
          ) : (
            <AkButton
              onClick={contactSupport}
              loading={requestFeature.isPending}
              disabled={requestFeature.isPending}
              data-test-store-release-readiness-upselling-contact
            >
              {akMT('imInterested')}
            </AkButton>
          )}
        </div>
      </div>
    </div>
  );
}
