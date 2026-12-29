import { apiRequest, REQUEST_ABORT_TIMEOUT_MS } from '@irene/api/request';
import { transformPaginatedResponse } from '@irene/api/utils/transforms';
import type { ApiPageEnvelope } from '@irene/api/utils/pagination';

import type {
  ApiOrganization,
  ApiOrganizationMe,
  ApiOrganizationMemberListRequest,
  ApiOrganizationMembership,
  ApiOrganizationNamespace,
  ApiOrganizationTeam,
  ApiOrganizationTeamListRequest,
  ApiOrganizationUser,
  ApiStoreknoxOrganization,
} from '@irene/api/services/organization';

import { OrganizationEndpoints } from './endpoints';

/** Talks to the endpoints describing the organization a signed-in account works in. */
export default class OrganizationService {
  /**
   * Fetches the organizations this account belongs to.
   * @returns The organizations, and the total count.
   */
  public static readonly getOrganizations = async () => {
    const page = await apiRequest.get<ApiPageEnvelope<ApiOrganization>>(
      OrganizationEndpoints.list(),
      { signal: AbortSignal.timeout(REQUEST_ABORT_TIMEOUT_MS) }
    );

    return transformPaginatedResponse(page);
  };

  /**
   * Fetches what this account may do within one organization.
   *
   * @param organizationId - The organization to ask about.
   * @returns The account's role and permissions there.
   */
  public static readonly getOrganizationMe = (organizationId: number | string) =>
    apiRequest.get<ApiOrganizationMe>(OrganizationEndpoints.me(organizationId), {
      signal: AbortSignal.timeout(REQUEST_ABORT_TIMEOUT_MS),
    });

  /**
   * Fetches one account's membership of an organization.
   *
   * @param organizationId - The organization the membership is in.
   * @param userId - The account whose membership to read.
   * @returns Their role, and when they joined and were last seen.
   */
  public static readonly getOrganizationMembership = (
    organizationId: number | string,
    userId: number | string
  ) =>
    apiRequest.get<ApiOrganizationMembership>(
      OrganizationEndpoints.member(organizationId, userId),
      { signal: AbortSignal.timeout(REQUEST_ABORT_TIMEOUT_MS) }
    );

  /**
   * Fetches one namespace an organization has claimed.
   *
   * @param organizationId - The organization the namespace belongs to.
   * @param namespaceId - The namespace to read.
   * @returns The namespace; rejects when it has been rejected and removed.
   */
  public static readonly getOrganizationNamespace = (
    organizationId: number | string,
    namespaceId: number | string
  ) =>
    apiRequest.get<ApiOrganizationNamespace>(
      OrganizationEndpoints.namespace(organizationId, namespaceId)
    );

  /**
   * Approves a namespace, which lets uploads under it through.
   *
   * @param organizationId - The organization the namespace belongs to.
   * @param namespaceId - The namespace to approve.
   * @returns The approved namespace.
   */
  public static readonly approveOrganizationNamespace = (
    organizationId: number | string,
    namespaceId: number | string
  ) =>
    apiRequest.put<ApiOrganizationNamespace>(
      OrganizationEndpoints.namespace(organizationId, namespaceId),
      { is_approved: true }
    );

  /**
   * Rejects a namespace, which removes it.
   *
   * @param organizationId - The organization the namespace belongs to.
   * @param namespaceId - The namespace to reject.
   */
  public static readonly rejectOrganizationNamespace = (
    organizationId: number | string,
    namespaceId: number | string
  ) => apiRequest.delete<void>(OrganizationEndpoints.namespace(organizationId, namespaceId));

  /**
   * Fetches a page of an organization's teams.
   *
   * @param organizationId - The organization whose teams to read.
   * @param params - The page size, and the text to filter team names by.
   * @returns The teams on the page, and the total count.
   */
  public static readonly getOrganizationTeams = async (
    organizationId: number | string,
    params: ApiOrganizationTeamListRequest
  ) => {
    const page = await apiRequest.get<ApiPageEnvelope<ApiOrganizationTeam>>(
      OrganizationEndpoints.teams(organizationId),
      { params }
    );

    return transformPaginatedResponse(page);
  };

  /**
   * Fetches the StoreKnox organization an account belongs to.
   *
   * The endpoint lists them, and an account has at most one, so the first is
   * the one in use.
   *
   * @returns The StoreKnox organization, or null when the account is in none.
   */
  public static readonly getStoreknoxOrganization = async () => {
    const page = await apiRequest.get<ApiPageEnvelope<ApiStoreknoxOrganization>>(
      OrganizationEndpoints.storeknoxOrganization(),
      { signal: AbortSignal.timeout(REQUEST_ABORT_TIMEOUT_MS) }
    );

    return transformPaginatedResponse(page).items[0] ?? null;
  };

  /**
   * Fetches a page of the people in an organization.
   *
   * @param organizationId - The organization to read.
   * @param params - The page size, offset, and the text to filter names by.
   * @returns The members on the page, and the total count.
   */
  public static readonly getOrganizationMembers = async (
    organizationId: number | string,
    params: ApiOrganizationMemberListRequest
  ) => {
    const page = await apiRequest.get<ApiPageEnvelope<ApiOrganizationMembership>>(
      OrganizationEndpoints.members(organizationId),
      { params, signal: AbortSignal.timeout(REQUEST_ABORT_TIMEOUT_MS) }
    );

    return transformPaginatedResponse(page);
  };

  /**
   * Fetches one account of an organization.
   *
   * The member list names an account by id alone, so a name or an address costs
   * a request of its own. Read once per account and held, since neither changes
   * while a drawer is open.
   *
   * @param organizationId - The organization the account belongs to.
   * @param userId - The account to read.
   * @returns Their name, address and whether the account is active.
   */
  public static readonly getOrganizationUser = (
    organizationId: number | string,
    userId: number | string
  ) =>
    apiRequest.get<ApiOrganizationUser>(OrganizationEndpoints.user(organizationId, userId), {
      signal: AbortSignal.timeout(REQUEST_ABORT_TIMEOUT_MS),
    });
}
