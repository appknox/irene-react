import { useQuery } from '@tanstack/react-query';

import { skFileOptions } from '@/features/storeknox/queries/inventory';
import { relationState } from '@/relations/relation-state';
import { skAppStates } from '@/relations/storeknox/sk-app';
import type { ApiSkInventoryApp } from '@irene/api/services/storeknox';

/**
 * An inventory app as a screen reads it: the record, its latest Appknox file and
 * every question that can be asked of it.
 *
 * The file is fetched rather than read off the app, since a 404 is how a page
 * learns the account cannot see it. `latestFileError` carries that failure.
 *
 * @param app - The app on screen, absent while it loads.
 */
export function useSkInventoryApp(app: ApiSkInventoryApp | undefined) {
  const fileId = app?.core_project_latest_version ?? null;

  const latestFile = useQuery({ ...skFileOptions(fileId ?? ''), enabled: fileId !== null });

  return {
    app,
    latestFile: latestFile.data,
    latestFileError: latestFile.error,
    hasLatestFile: fileId !== null,
    ...skAppStates(app),
    ...relationState([latestFile]),
  };
}
