import type { ApiUser, ApiUserResponse } from '@irene/api/services/user';
import type { ApiListResponse, ApiPage } from '@irene/api/utils/pagination';

import type {
  ApiVulnerability,
  ApiVulnerabilityListResponse,
} from '@irene/api/services/vulnerability';

/**
 * Turns the server's list response into the page shape the app reads.
 *
 * An endpoint that pages its list answers a wrapper carrying the total and the
 * links either side; one that pages nothing answers the rows themselves. Which
 * of the two an endpoint uses is the server's own choice, so both are read here
 * rather than by each service: a service that expected only the wrapper would
 * read an unpaged list as empty and draw its table with no rows at all.
 *
 * @param response - The list response exactly as the server sent it.
 * @returns The rows, the total, whether there is more either side, and the server's own page links.
 */
export const transformPaginatedResponse = <T>(response: ApiListResponse<T>): ApiPage<T> => {
  if (Array.isArray(response)) {
    return {
      items: response,
      count: response.length,
      hasNext: false,
      hasPrevious: false,
      nextUrl: null,
      previousUrl: null,
    };
  }

  return {
    items: response?.results ?? [],
    count: response?.count ?? 0,
    hasNext: Boolean(response?.next),
    hasPrevious: Boolean(response?.previous),
    nextUrl: response?.next ?? null,
    previousUrl: response?.previous ?? null,
  };
};

/**
 * Takes the envelope off the account, and names the attributes the way the rest
 * of the API names its fields. A field the server withheld reads as nothing
 * rather than as an empty value.
 *
 * @param response - The account response exactly as the server sent it.
 * @returns The account.
 */
export function transformUserResponse({ data }: ApiUserResponse): ApiUser {
  const { id, attributes } = data;

  return {
    id,
    uuid: attributes.uuid,
    username: attributes.username,
    first_name: attributes['first-name'],
    last_name: attributes['last-name'],
    lang: attributes.lang,
    email: attributes.email ?? null,
    mfa_method: attributes['mfa-method'] ?? null,
    is_trial: Boolean(attributes['is-trial']),
    can_disable_mfa: Boolean(attributes['can-disable-mfa']),
    freshchat_hash: attributes['freshchat-hash'] ?? null,
    socket_id: attributes['socket-id'] ?? null,
  };
}

/**
 * Takes the envelope off the vulnerability catalogue, and names the attributes
 * the way the rest of the API names its fields.
 *
 * @param response - The catalogue response exactly as the server sent it.
 * @returns The vulnerabilities.
 */
export function transformVulnerabilityListResponse(
  response: ApiVulnerabilityListResponse
): ApiVulnerability[] {
  return (response.data ?? []).map(({ id, attributes }) => ({
    id,
    uuid: attributes.uuid,
    name: attributes.name,
    description: attributes.description,
    question: attributes.question,
    success_message: attributes['success-message'],
    business_implication: attributes['business-implication'],
    intro: attributes.intro,
    compliant: attributes.compliant,
    non_compliant: attributes['non-compliant'],
    related_to: attributes['related-to'],
    types: attributes.types,
    is_active: attributes['is-active'],
  }));
}
