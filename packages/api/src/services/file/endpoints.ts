import { API_NAMESPACES } from '@irene/api/namespaces';

/** Paths for an uploaded file. */
export const FileEndpoints = {
  /** One file, by its id. */
  file: (id: number | string) => `${API_NAMESPACES.v3}/files/${encodeURIComponent(id)}` as const,
};
