/** The platforms a project can be built for: Android, iOS, Windows. */
export type ApiProjectPlatform = 0 | 1 | 2;

/** A tag on a file, which the listing shows as a chip. */
export interface ApiProjectFileTag {
  id: number;
  name: string;
}

/**
 * The file embedded in a project.
 *
 * `v3/projects` embeds the project's most recent file whole rather than by id,
 * so the listing draws a row from one response. Only the fields the listing
 * reads are listed; a field a screen starts reading is added here. `manual`
 * carries how far a requested manual scan has got, as `ENUMS.MANUAL`, and
 * `knoxiq_status` how the file stands with KnoxIQ, as `ENUMS.KNOXIQ_SCAN_STATUS`.
 */
export interface ApiProjectLastFile {
  id: number;
  name: string;
  version: string;
  version_code: string;
  icon_url: string;
  created_on: string;
  is_static_done: boolean;
  is_dynamic_done: boolean;
  is_api_done: boolean;
  is_manual_done: boolean;
  is_active: boolean;
  manual: number;
  knoxiq_status: number;
  is_knoxiq_automated: boolean;
  tags: ApiProjectFileTag[];
}

/**
 * A project as v3/projects returns it. Field names are the API's.
 *
 * `last_file` is null on a project nothing has been uploaded to yet.
 */
export interface ApiProject {
  id: number;
  uuid: string;
  organization: number;
  name: string;
  package_name: string;
  platform: ApiProjectPlatform;
  file_count: number;
  active_profile_id: number | null;
  is_api_scan_enabled: boolean;
  is_manual_scan_available: boolean;
  show_unknown_analysis: boolean;
  created_on: string;
  updated_on: string;
  last_file_created_on: string | null;
  last_file: ApiProjectLastFile | null;
}

/**
 * What the list endpoint accepts.
 *
 * `q` filters by package name and `sorting` takes a field name prefixed with
 * `-` for descending. `platform`, `scan_type` and `team` are left out rather
 * than sent empty, because the server reads any present value as a filter.
 */
export interface ApiProjectListRequest {
  limit: number;
  offset: number;
  q?: string;
  sorting?: string;
  platform?: number;
  team?: string;
  scan_type?: number;
}
