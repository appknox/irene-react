import { getIntegrationErrorDetail } from './errors';

/** The words one threshold-only integration is described by. */
export interface ThresholdSinkLabels {
  id: string;
  title: string;
  description: string;
  logo: string;
  selectButtonText: string;
  drawerTitle: string;
  selectNote: string;
  confirmRemove: string;
  integratedMessage: string;
  updatedMessage: string;
  removedMessage: string;
}

/** The sentences the server refuses a threshold-only integration's config with. */
export interface ThresholdSinkDetails {
  notIntegrated: string;
  notConnected: string;
}

/** Why a project's configuration could not be read. */
export interface ThresholdSinkState {
  noIntegration: boolean;
  noAccess: boolean;
}

/**
 * Reads why the server would not hand over a project's configuration.
 *
 * The three refusals mean different things to the reader: the organization
 * never connected the integration, this account cannot see it, or the server
 * has no such path at all, which is both.
 *
 * @param error - Whatever the read rejected with, or nothing where it succeeded.
 * @param details - The sentences this integration refuses with.
 * @returns Whether the integration is missing and whether access is withheld.
 */
export function getThresholdSinkState(
  error: unknown,
  details: ThresholdSinkDetails
): ThresholdSinkState {
  if (error === null || error === undefined) {
    return { noIntegration: false, noAccess: false };
  }

  const detail = getIntegrationErrorDetail(error);

  if (detail === details.notIntegrated) {
    return { noIntegration: true, noAccess: false };
  }

  if (detail === details.notConnected) {
    return { noIntegration: false, noAccess: true };
  }

  if (detail.includes('Not Found')) {
    return { noIntegration: true, noAccess: true };
  }

  return { noIntegration: false, noAccess: false };
}
