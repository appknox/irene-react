import { API_NAMESPACES } from '@irene/api/namespaces';

/** Paths for KnoxIQ, the AI grading of a scanned file's findings. */
export const KnoxiqEndpoints = {
  /** One file's KnoxIQ scan: posted to start one, read for how far it has got. */
  scan: (fileId: number | string) =>
    `${API_NAMESPACES.v1}/knoxiq/file/${encodeURIComponent(fileId)}/knoxiq_scan/` as const,
};
