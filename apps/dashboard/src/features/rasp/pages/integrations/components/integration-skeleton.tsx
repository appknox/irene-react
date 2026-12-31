import { akMT } from '@irene/translations/intl';
import { AkSkeleton } from '@irene/ui/ak-skeleton';

/** An integration's header before it has arrived. */
export const IntegrationSkeleton = () => (
  <div role="status" className="flex flex-wrap items-start justify-between gap-4">
    <span className="sr-only">{akMT('rasp.integrations.loading')}</span>

    <div className="flex flex-col gap-2">
      <AkSkeleton className="h-8 w-64" />

      <AkSkeleton className="h-4 w-48" />

      <AkSkeleton className="h-5.5 w-16" />
    </div>

    <div className="flex gap-3">
      <AkSkeleton className="h-9 w-16" />

      <AkSkeleton className="h-9 w-36" />

      <AkSkeleton className="size-9" />
    </div>
  </div>
);
