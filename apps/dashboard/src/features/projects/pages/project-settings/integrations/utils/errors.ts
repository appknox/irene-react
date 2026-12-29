import { getApiErrorMessage, getApiErrorStatus, getApiFieldErrors } from '@irene/api/utils/errors';
import { HTTP_STATUS_CODES } from '@irene/constants';

/** The fields an integration's save is refused on. */
type IntegrationField =
  'account' | 'repo' | 'risk_threshold' | 'riskThreshold' | 'project_key' | 'project_name';

/**
 * Reads the one sentence the server gave for refusing a request.
 *
 * Every integration tells its states apart by this sentence rather than by the
 * status, because the same 404 means both "never connected" and "connected but
 * nothing chosen".
 *
 * @param error - Whatever the request rejected with.
 * @returns The server's own sentence, or an empty string where it gave none.
 */
export const getIntegrationErrorDetail = (error: unknown) => getApiErrorMessage(error) ?? '';

/**
 * Whether the server refused a save because the severity was out of range.
 *
 * @param error - Whatever the save rejected with.
 * @returns Whether the complaint was about the severity.
 */
export const isInvalidThresholdError = (error: unknown) => {
  const fields = getApiFieldErrors<IntegrationField>(error);

  return fields.risk_threshold !== undefined || fields.riskThreshold !== undefined;
};

/**
 * Whether the server refused a save because it does not hold that project.
 *
 * @param error - Whatever the save rejected with.
 * @returns Whether the complaint was about the chosen project or repository.
 */
export const isInvalidProjectError = (error: unknown) => {
  const fields = getApiFieldErrors<IntegrationField>(error);

  return (
    fields.account !== undefined ||
    fields.repo !== undefined ||
    fields.project_key !== undefined ||
    fields.project_name !== undefined
  );
};

/**
 * Whether the request never reached the integration because it is not there.
 *
 * @param error - Whatever the request rejected with.
 * @returns Whether the server answered 404.
 */
export const isNotFoundError = (error: unknown) =>
  getApiErrorStatus(error) === HTTP_STATUS_CODES.NOT_FOUND;
