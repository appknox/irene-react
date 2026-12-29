import { getApiErrorStatus } from '@irene/api/utils/errors';
import { HTTP_STATUS_CODES } from '@irene/constants';
import { openThroughHost } from '@irene/ember-bridge/host-navigation';
import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';

import { CbomNotice } from '@/features/sbom/pages/cbom/components/notice';

interface LoadFailureProps {
  error: unknown;
  listAddress: string;
  isRetrying: boolean;
  onRetry: () => void;
}

/**
 * Says why there is no asset to show, and what to do then.
 *
 * Every scan of a file lists its assets anew, so a link from before the last one leads nowhere.
 * Asking again does not help with that, and the list does.
 *
 * @param props.error - What the request was refused with.
 * @param props.listAddress - Where the list of the file is.
 * @param props.isRetrying - Whether it is being asked for again now.
 * @param props.onRetry - Called to ask for it again.
 */
export function LoadFailure({
  error,
  listAddress,
  isRetrying,
  onRetry,
}: Readonly<LoadFailureProps>) {
  const isMissing = getApiErrorStatus(error) === HTTP_STATUS_CODES.NOT_FOUND;

  return (
    <div className="w-full rounded-xs border border-border bg-background">
      {isMissing ? (
        <CbomNotice
          isFailure
          title={akMT('sbomModule.cbom.details.notFound.title')}
          description={akMT('sbomModule.cbom.details.notFound.description')}
          action={
            <AkButton variant="outlined" asChild>
              <a href={listAddress} onClick={openThroughHost(listAddress)}>
                {akMT('sbomModule.cbom.details.notFound.action')}
              </a>
            </AkButton>
          }
        />
      ) : (
        <CbomNotice
          isFailure
          title={akMT('sbomModule.cbom.details.loadError.title')}
          description={akMT('sbomModule.cbom.details.loadError.description')}
          action={
            <AkButton variant="outlined" loading={isRetrying} onClick={onRetry}>
              {akMT('retry')}
            </AkButton>
          }
        />
      )}
    </div>
  );
}
