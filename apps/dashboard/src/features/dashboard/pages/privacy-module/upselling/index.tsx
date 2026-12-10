import { useMutation } from '@tanstack/react-query';
import { Fragment, useState } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkMessageTranslate } from '@irene/translations/ak-message-translate';
import { PrivacyService } from '@irene/api/services/privacy';
import { AkButton } from '@irene/ui/ak-button';
import { AkDivider } from '@irene/ui/ak-divider';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkTypography } from '@irene/ui/ak-typography';
import { akNotify } from '@irene/ui/notify';
import ThumbsUpIcon from '@irene/ui/svgs/thumbs-up-icon.svg?react';

import { hasRequestedPrivacyModule, rememberPrivacyModuleRequest } from './storage';

/** What the module does, in the order irene lists it. */
const FEATURE_IDS = [
  'privacyModule.features.trackers',
  'privacyModule.features.dangPerms',
  'privacyModule.features.pii',
  'privacyModule.features.geoLoc',
] as const;

/**
 * What the privacy module is, for an organization that has not bought it.
 *
 * The ask raises a ticket rather than changing anything, so there is nothing to
 * read back: the browser remembers it was made and the screen says so.
 */
export function PrivacyUpsellingPage() {
  const [hasAsked, setHasAsked] = useState(hasRequestedPrivacyModule);

  const contactSupport = useMutation({
    mutationFn: () => PrivacyService.requestPrivacyModule(),

    onSuccess: () => {
      rememberPrivacyModuleRequest();
      setHasAsked(true);
    },

    onError: () => akNotify.error(akMT('pleaseTryAgain')),
  });

  return (
    <div className="p-4" data-test-privacy-upselling>
      <div className="flex flex-col overflow-hidden rounded-sm border border-border bg-background">
        <div className="flex items-center justify-center bg-background-subtle py-6">
          <img
            src="/images/privacy-upselling.png"
            alt=""
            width={434}
            height={274}
            data-test-privacy-upselling-image
          />
        </div>

        <div className="flex flex-col gap-3 p-5">
          <AkTypography variant="h5" data-test-privacy-upselling-title>
            {akMT('privacyModule.introducing')}
          </AkTypography>

          <AkTypography data-test-privacy-upselling-subtitle>
            {akMT('privacyModule.overview')}
          </AkTypography>

          <AkDivider color="dark" />

          {FEATURE_IDS.map((id) => (
            <div key={id} className="flex items-center gap-2" data-test-privacy-upselling-feature>
              <AkIcon
                name="material-symbols:verified-user"
                className="size-4.5 shrink-0 text-success"
              />

              <AkTypography>
                <AkMessageTranslate id={id} />
              </AkTypography>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-2 border-t border-divider px-5 py-4">
          {hasAsked ? (
            <Fragment>
              <ThumbsUpIcon className="size-6 shrink-0" data-test-privacy-upselling-thumbs-up />

              <AkTypography data-test-privacy-upselling-success>
                <AkMessageTranslate id="privacyModule.contactMessage" />
              </AkTypography>
            </Fragment>
          ) : (
            <AkButton
              onClick={() => contactSupport.mutate()}
              loading={contactSupport.isPending}
              disabled={contactSupport.isPending}
              data-test-privacy-upselling-contact
            >
              {akMT('imInterested')}
            </AkButton>
          )}
        </div>
      </div>
    </div>
  );
}
