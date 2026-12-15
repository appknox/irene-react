import { API_NAMESPACES } from '@irene/api/namespaces';

/** Paths for the uploads an account has made. */
export const SubmissionEndpoints = {
  /** Every submission of the signed-in account, newest first. */
  list: () => `${API_NAMESPACES.v1}/submissions` as const,

  /** One submission, which is where a file pulled from a store came from. */
  detail: (id: number | string) =>
    `${API_NAMESPACES.v1}/submissions/${encodeURIComponent(id)}` as const,
};
