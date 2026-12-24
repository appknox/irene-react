import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';

import { akMT } from '@irene/translations/intl';
import { akNotify } from '@irene/ui/notify';
import type { SbomComponent } from '@irene/api/services/sbom';

import {
  scanDetailsComponentQuery,
  type ScanDetailsParams,
} from '@/features/sbom/utils/list-params';

import { sbomFileComponentsQuery } from '@/features/sbom/queries/sbom';

/** A page of a scan's components as the list draws it. */
export interface ScanComponents {
  items: SbomComponent[];
  total: number;
  isLoading: boolean;
}

/**
 * The page of components the list shows. Nothing is asked for under the tree,
 * which reads its own nodes.
 *
 * A refused request says so and empties the list, so the page of another filter
 * is never left on screen.
 *
 * @param fileId - The scan.
 * @param params - What the address narrows the view to.
 */
export function useScanComponents(fileId: string, params: ScanDetailsParams): ScanComponents {
  const isListShown = params.viewType === 'list';

  const list = useQuery({
    ...sbomFileComponentsQuery(fileId, scanDetailsComponentQuery(params)),
    enabled: isListShown,
  });

  useEffect(() => {
    if (list.isError) {
      akNotify.error(akMT('sbomModule.componentsLoadFailed'));
    }
  }, [list.isError, list.errorUpdatedAt]);

  const page = list.isError ? undefined : list.data;

  return {
    items: page?.items ?? [],
    total: page?.count ?? 0,
    isLoading: isListShown && (list.isPending || list.isPlaceholderData),
  };
}
