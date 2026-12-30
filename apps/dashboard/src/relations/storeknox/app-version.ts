import { useQuery } from '@tanstack/react-query';

import { skFileOptions } from '@/features/storeknox/queries/inventory';
import { relationState } from '@/relations/relation-state';
import type { ApiSkAppVersion } from '@irene/api/services/storeknox';

/**
 * A store version as a screen reads it: the record and the Appknox file it was
 * uploaded as.
 *
 * `upload_submission` is not fetched here, because a version's upload is
 * followed through websocket events by `useTrackedSubmission`.
 *
 * @param version - The version on screen, absent while it loads.
 */
export function useSkAppVersion(version: ApiSkAppVersion | undefined) {
  const fileId = version?.file ?? null;
  const file = useQuery({ ...skFileOptions(fileId ?? ''), enabled: fileId !== null });

  return {
    version,
    file: file.data,
    hasFile: fileId !== null,
    canInitiateUpload: version?.can_initiate_upload ?? false,
    ...relationState([file]),
  };
}
