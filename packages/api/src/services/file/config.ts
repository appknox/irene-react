import { API_NAMESPACES } from '@irene/api/namespaces';

/** Paths for the file endpoints. */
export const FileEndpoints = {
  /** One uploaded binary, which every scan and report hangs off. */
  detail: (id: number | string) =>
    `${API_NAMESPACES.v3}/files/${encodeURIComponent(id)}` as const,
};
