import { Fragment, useState } from 'react';

import { getApiErrorMessage, unlessRateLimited } from '@irene/api/utils/errors';
import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkTypography } from '@irene/ui/ak-typography';
import { akNotify } from '@irene/ui/notify';
import ThumbsUpIcon from '@irene/ui/svgs/thumbs-up-icon.svg?react';

import { useRequestSbomFeature } from '@/features/sbom/queries/sbom';

import { hasRequestedSbom, rememberSbomRequest } from './storage';

/** Props for the `SbomRequestFooter` component. */
interface SbomRequestFooterProps {
  onRequested?: () => void;
}

/**
 * The button that asks for the SBOM feature, or the message that it was asked for.
 *
 * A successful request is remembered by the browser, so a later visit shows the message. A refused
 * one says why and keeps the button.
 *
 * @param props.onRequested - Called once after the request succeeds.
 */
export function SbomRequestFooter({ onRequested }: Readonly<SbomRequestFooterProps>) {
  const [hasRequested, setHasRequested] = useState(hasRequestedSbom);
  const requestFeature = useRequestSbomFeature();

  const askForFeature = () =>
    requestFeature.mutate(undefined, {
      onSuccess: () => {
        rememberSbomRequest();
        setHasRequested(true);
        onRequested?.();
      },

      /* The countdown already reports a rate-limited request. */
      onError: unlessRateLimited((error) =>
        akNotify.error(getApiErrorMessage(error) ?? akMT('pleaseTryAgain'))
      ),
    });

  return (
    <div className="flex w-full items-center gap-1.75 bg-background px-17.5 py-3.5 shadow-4">
      {hasRequested ? (
        <Fragment>
          <ThumbsUpIcon className="size-6.5 shrink-0" data-test-sbom-upselling-thumbs-up />

          <AkTypography data-test-sbom-upselling-success>
            {akMT('sbomModule.sbomContactMessage')}
          </AkTypography>
        </Fragment>
      ) : (
        <AkButton
          loading={requestFeature.isPending}
          disabled={requestFeature.isPending}
          onClick={askForFeature}
          data-test-sbom-upselling-contact
        >
          {akMT('imInterested')}
        </AkButton>
      )}
    </div>
  );
}
