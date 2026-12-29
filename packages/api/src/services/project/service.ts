import { tagRecordForCaching } from '@irene/api/normalization';
import { apiRequest } from '@irene/api/request';
import { transformPaginatedResponse } from '@irene/api/utils/transforms';
import type { ApiPage, ApiPageEnvelope } from '@irene/api/utils/pagination';

import type {
  ApiProject,
  ApiProjectAccessListRequest,
  ApiProjectCollaborator,
  ApiProjectListRequest,
  ApiProjectTeam,
} from '@irene/api/services/project';

import { ProjectEndpoints } from './endpoints';

/**
 * Reads an access flag as a strict boolean.
 *
 * The access endpoints answer `write` as a JSON boolean for some records and as
 * the strings `"true"` and `"false"` for others. A string is truthy whatever it
 * holds, so `"false"` would tick the box it is drawn in and keep it ticked
 * through every change.
 *
 * @param value - The flag as the server sent it.
 * @returns What it means.
 */
function readsAsTrue(value: unknown): boolean {
  return typeof value === 'string' ? value.toLowerCase() === 'true' : value === true;
}

/**
 * Normalises the write flag on one page of team or collaborator records.
 *
 * @param page - The page as it was read.
 * @returns The same page with its write flag as a boolean.
 */
function withAccessFlags<I extends { write: boolean }>(page: ApiPage<I>): ApiPage<I> {
  return {
    ...page,
    items: page.items.map((item) => ({ ...item, write: readsAsTrue(item.write) })),
  };
}

/** Talks to the project endpoints. */
export default class ProjectService {
  /**
   * Fetches a page of projects and unwraps the DRF envelope.
   *
   * Each row's last file is tagged, because that is the record the server
   * pushes as a scan progresses. Without the tag a row keeps the scan
   * statuses it was first served until the whole page is read again.
   *
   * @param params - The page size, offset and search text.
   * @returns The projects on the page, the total count, and whether more pages exist either side.
   */
  public static readonly getProjects = async (params: ApiProjectListRequest) => {
    const url = ProjectEndpoints.list();
    const page = await apiRequest.get<ApiPageEnvelope<ApiProject>>(url, { params });
    const { items, ...rest } = transformPaginatedResponse(page);

    return {
      ...rest,
      items: items.map((project) =>
        project.last_file === null
          ? project
          : { ...project, last_file: tagRecordForCaching('file', project.last_file) }
      ),
    };
  };

  /**
   * Fetches one project.
   * @param id - The project id.
   * @returns The project.
   */
  public static readonly getProject = (id: number | string) =>
    apiRequest.get<ApiProject>(ProjectEndpoints.detail(id));

  /**
   * Fetches a page of the teams given access to a project.
   *
   * @param organizationId - The organization the project belongs to.
   * @param projectId - The project to read access for.
   * @param params - The page size and offset.
   * @returns The teams on the page, and the total count.
   */
  public static readonly getProjectTeams = async (
    organizationId: number | string,
    projectId: number | string,
    params: ApiProjectAccessListRequest
  ) => {
    const page = await apiRequest.get<ApiPageEnvelope<ApiProjectTeam>>(
      ProjectEndpoints.teams(organizationId, projectId),
      { params }
    );

    return withAccessFlags(transformPaginatedResponse(page));
  };

  /**
   * Changes whether a team may write to a project.
   *
   * @param organizationId - The organization the project belongs to.
   * @param teamId - The team whose access changes.
   * @param projectId - The project the access is to.
   * @param write - Whether the team may change the project.
   */
  public static readonly updateProjectTeamAccess = (
    organizationId: number | string,
    teamId: number | string,
    projectId: number | string,
    write: boolean
  ) =>
    apiRequest.put<void>(ProjectEndpoints.teamProject(organizationId, teamId, projectId), {
      write,
    });

  /**
   * Withdraws a team's access to a project.
   *
   * @param organizationId - The organization the project belongs to.
   * @param teamId - The team whose access is withdrawn.
   * @param projectId - The project the access is to.
   */
  public static readonly removeProjectTeam = (
    organizationId: number | string,
    teamId: number | string,
    projectId: number | string
  ) => apiRequest.delete<void>(ProjectEndpoints.teamProject(organizationId, teamId, projectId));

  /**
   * Fetches a page of the people given access to a project directly.
   *
   * @param organizationId - The organization the project belongs to.
   * @param projectId - The project to read access for.
   * @param params - The page size and offset.
   * @returns The collaborators on the page, and the total count.
   */
  public static readonly getProjectCollaborators = async (
    organizationId: number | string,
    projectId: number | string,
    params: ApiProjectAccessListRequest
  ) => {
    const page = await apiRequest.get<ApiPageEnvelope<ApiProjectCollaborator>>(
      ProjectEndpoints.collaborators(organizationId, projectId),
      { params }
    );

    return withAccessFlags(transformPaginatedResponse(page));
  };

  /**
   * Gives a person access to a project directly.
   *
   * The same path and verb as changing their access: the server takes the
   * person's own id, and creates the collaboration where there is none.
   *
   * @param organizationId - The organization the project belongs to.
   * @param projectId - The project to give access to.
   * @param userId - The person to give it to.
   */
  public static readonly addProjectCollaborator = (
    organizationId: number | string,
    projectId: number | string,
    userId: number | string
  ) =>
    apiRequest.put<void>(ProjectEndpoints.collaborator(organizationId, projectId, userId), {
      write: false,
    });

  /**
   * Changes whether a collaborator may write to a project.
   *
   * @param organizationId - The organization the project belongs to.
   * @param projectId - The project the access is to.
   * @param collaboratorId - The collaboration whose access changes.
   * @param write - Whether they may change the project.
   */
  public static readonly updateProjectCollaboratorAccess = (
    organizationId: number | string,
    projectId: number | string,
    collaboratorId: number | string,
    write: boolean
  ) =>
    apiRequest.put<void>(ProjectEndpoints.collaborator(organizationId, projectId, collaboratorId), {
      write,
    });

  /**
   * Withdraws a collaborator's access to a project.
   *
   * @param organizationId - The organization the project belongs to.
   * @param projectId - The project the access is to.
   * @param collaboratorId - The collaboration to withdraw.
   */
  public static readonly removeProjectCollaborator = (
    organizationId: number | string,
    projectId: number | string,
    collaboratorId: number | string
  ) =>
    apiRequest.delete<void>(
      ProjectEndpoints.collaborator(organizationId, projectId, collaboratorId)
    );
}
