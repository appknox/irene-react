import { tagRecordForCaching } from '@irene/api/normalization';
import { apiRequest } from '@irene/api/request';
import { transformPaginatedResponse } from '@irene/api/utils/transforms';
import type { ApiProject, ApiProjectListRequest } from '@irene/api/services/project';
import type { ApiPageEnvelope } from '@irene/api/utils/pagination';

import { ProjectEndpoints } from './endpoints';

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
}
