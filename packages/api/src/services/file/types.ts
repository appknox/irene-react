/** One file, as the server sends it; only the fields a screen reads are named. */
export interface ApiFile {
  id: number | string;
  version: string;
  version_code: string;
}

/** The part of a file a screen shows beside its name: which build it is. */
export interface FileSummary {
  id: string;
  version: string;
  versionCode: string;
}
