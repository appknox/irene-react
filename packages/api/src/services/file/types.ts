/** A file as v3/files returns it. Field names are the API's. */
export interface ApiFile {
  id: number;
  uuid: string;
  name: string;
  version: string;
  version_code: string;
  icon_url: string;
  project: number;
  created_on: string;
  is_active: boolean;
  submission: number | null;
}
