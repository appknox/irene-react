import { API_NAMESPACES } from '@irene/api/namespaces';

/** Paths for the project endpoints. */
export const ProjectEndpoints = {
  list: () => `${API_NAMESPACES.v3}/projects` as const,

  /** One project, which the file list and its settings hang off. */
  detail: (id: number | string) =>
    `${API_NAMESPACES.v3}/projects/${encodeURIComponent(id)}` as const,

  /** The teams given access to a project, which its general settings list. */
  teams: (organizationId: number | string, projectId: number | string) =>
    `${API_NAMESPACES.v1}/organizations/${encodeURIComponent(organizationId)}/projects/${encodeURIComponent(projectId)}/teams` as const,

  /** The people given access to a project directly rather than through a team. */
  collaborators: (organizationId: number | string, projectId: number | string) =>
    `${API_NAMESPACES.v1}/organizations/${encodeURIComponent(organizationId)}/projects/${encodeURIComponent(projectId)}/collaborators` as const,

  /** One of those people, whose access is changed or withdrawn. */
  collaborator: (
    organizationId: number | string,
    projectId: number | string,
    collaboratorId: number | string
  ) =>
    `${API_NAMESPACES.v1}/organizations/${encodeURIComponent(organizationId)}/projects/${encodeURIComponent(projectId)}/collaborators/${encodeURIComponent(collaboratorId)}` as const,

  /*
    A team's access to one project, which is where that access is changed or
    withdrawn. The server keeps it under the team rather than under the project,
    so this path is not the one the list above is read from.
  */
  teamProject: (
    organizationId: number | string,
    teamId: number | string,
    projectId: number | string
  ) =>
    `${API_NAMESPACES.v1}/organizations/${encodeURIComponent(organizationId)}/teams/${encodeURIComponent(teamId)}/projects/${encodeURIComponent(projectId)}` as const,
};
