import { API_NAMESPACES } from '@irene/api/namespaces';

/** Paths for one scanned file on Appknox. */
export const FileEndpoints = {
  /** The finding counts of one file, by severity. */
  risk: (fileId: number | string) =>
    `${API_NAMESPACES.v3}/files/${encodeURIComponent(fileId)}/risk` as const,

  /** How exploitable one file's findings are, which only KnoxIQ grades. */
  exploitability: (fileId: number | string) =>
    `${API_NAMESPACES.v3}/files/${encodeURIComponent(fileId)}/exploitability` as const,
};
