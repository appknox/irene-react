import commondrf from './commondrf';

/** The part of the CBOM summary this app reads; the CBOM screen reads the rest itself. */
export interface SbomCbomSummaryResponse {
  scan_status: 'completed' | 'failed' | 'not_scanned';
}

export default class SbomFileAdapter extends commondrf {
  _buildURL(modelName?: string | number, id?: string | number) {
    const baseURL = `${this.namespace_v2}/sb_files`;

    if (id) {
      return this.buildURLFromBase(`${baseURL}/${encodeURIComponent(id)}`);
    }

    return this.buildURLFromBase(baseURL);
  }

  urlForQuery(query: { sbomProjectId?: string | number }) {
    const baseURL = this.buildURLFromBase(
      `${this.namespace_v2}/sb_projects/${query.sbomProjectId}`
    );

    return `${baseURL}/sb_files`;
  }

  /** Fetches how the cryptography (CBOM) scan of an SBOM file ended. */
  getCbomSummary(sbomFileId: string | number) {
    const url = `${this._buildURL('sbom-file', sbomFileId)}/crypto_assets/summary`;

    return this.ajax(url, 'GET') as Promise<SbomCbomSummaryResponse>;
  }
}

declare module 'ember-data/types/registries/adapter' {
  export default interface AdapterRegistry {
    'sbom-file': SbomFileAdapter;
  }
}
