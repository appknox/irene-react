import { queryOptions } from '@tanstack/react-query';
import { FileService } from '@irene/api/services/file';

/** The cache keys for the uploaded binaries a scan runs against. */
export const fileKeys = {
  all: () => ['file'] as const,
  detail: (id: number | string) => [...fileKeys.all(), 'detail', id] as const,
};

/**
 * Builds the query for one file.
 *
 * A file never changes once uploaded, so it is read once and kept.
 *
 * @param id - The file id.
 * @returns Query options resolving to the file.
 */
export const fileOptions = (id: number | string) =>
  queryOptions({
    queryKey: fileKeys.detail(id),
    queryFn: () => FileService.getFile(id),
    staleTime: Infinity,
  });
