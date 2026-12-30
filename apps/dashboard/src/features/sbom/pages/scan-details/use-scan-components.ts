import { useQuery } from '@tanstack/react-query';

import { akMT } from '@irene/translations/intl';
import type { SbomComponent } from '@irene/api/services/sbom';

import {
  scanDetailsComponentQuery,
  type ScanDetailsParams,
} from '@/features/sbom/utils/list-params';

import { useListAnswer } from '@/features/sbom/hooks/use-list-answer';
import { sbomFileComponentsQuery } from '@/features/sbom/queries/sbom';

/** A page of a scan's components as the list draws it. */
export interface ScanComponents {
  items: SbomComponent[];
  total: number;
  isLoading: boolean;
  /** Whether the server refused the page, so an empty list is not one with nothing in it. */
  isRefused: boolean;
}

/**
 * The page of components the list shows. Nothing is asked for under the tree,
 * which reads its own nodes.
 *
 * A refused request says so and empties the list, so the page of another filter
 * is never left on screen. The count of the pages before it stands.
 *
 * @param fileId - The scan.
 * @param params - What the address narrows the view to.
 */
export function useScanComponents(fileId: string, params: ScanDetailsParams): ScanComponents {
  const isListShown = params.viewType === 'list';

  const query = scanDetailsComponentQuery(params);

  const list = useQuery({ ...sbomFileComponentsQuery(fileId, query), enabled: isListShown });

  const { total, isRefused } = useListAnswer(
    list,
    JSON.stringify([fileId, { ...query, limit: undefined, offset: undefined }]),
    akMT('sbomModule.componentsLoadFailed')
  );

  return {
    items: list.data?.items ?? [],
    total,
    isRefused,
    isLoading: isListShown && (list.isPending || list.isPlaceholderData),
  };
}
