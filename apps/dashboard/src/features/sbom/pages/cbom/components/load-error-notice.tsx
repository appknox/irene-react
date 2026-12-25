import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';

import { CbomNotice } from './notice';

interface LoadErrorNoticeProps {
  isRetrying: boolean;
  onRetry: () => void;
}

/**
 * Says that a request failed, and offers to make it again.
 *
 * @param props.isRetrying - Whether it is being made again now.
 * @param props.onRetry - Called to make it again.
 */
export function LoadErrorNotice({ isRetrying, onRetry }: Readonly<LoadErrorNoticeProps>) {
  return (
    <CbomNotice
      isFailure
      title={akMT('sbomModule.cbom.loadError.title')}
      description={akMT('sbomModule.cbom.loadError.description')}
      action={
        <AkButton variant="outlined" loading={isRetrying} onClick={onRetry}>
          {akMT('retry')}
        </AkButton>
      }
    />
  );
}
