import { useCallback, useState } from 'react';

import {
  projectViewTypeSchema,
  type ProjectViewType,
} from '@/features/projects/schemas/column-preferences';

import { readStoredValue, writeStoredValue } from '@irene/utils/local-storage';

/** Where the view the reader last chose is kept. */
const STORAGE_KEY = 'irene:project-view-type';

/* The key the Ember listing wrote, read once so the reader's choice carries over. */
const LEGACY_STORAGE_KEY = 'projectViewType';

/**
 * Which of the two listings a project is drawn in, remembered across visits.
 *
 * @returns The view on screen, and a setter that also stores it.
 */
export function useProjectListView() {
  const [viewType, setViewType] = useState<ProjectViewType>(() => {
    const parsed = projectViewTypeSchema.safeParse(
      readStoredValue(STORAGE_KEY, LEGACY_STORAGE_KEY)
    );

    /* The card view is what the listing opens in. */
    return parsed.success ? parsed.data : 'card';
  });

  const chooseViewType = useCallback((next: ProjectViewType) => {
    setViewType(next);
    writeStoredValue(STORAGE_KEY, next);
  }, []);

  return { viewType, chooseViewType };
}
