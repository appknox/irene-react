/** The page and the filters of the CBOM list, as its React screen asks the server for them. */
export interface CbomListRequest {
  q?: string | null;
  asset_type?: string | null;
  source?: string | null;
  strength?: string | null;
  limit?: number | string | null;
  offset?: number | string | null;
}

/** What the list opens on, which the URL leaves out. */
const DEFAULT_LIMIT = 25;

/** Takes the page and the filters of the CBOM list out of the URL. */
export const NO_CBOM_LIST_PARAMS = {
  crypto_query: null,
  crypto_type: null,
  crypto_source: null,
  crypto_strength: null,
  crypto_limit: null,
  crypto_offset: null,
};

/**
 * Names what the CBOM list was asked for as the query params of the scan page.
 *
 * @param request - The page and the filters the list is on.
 * @returns A value for each param, null where the list is on its default.
 */
export function cbomListParams(request: CbomListRequest) {
  return {
    crypto_query: request.q || null,
    crypto_type: request.asset_type || null,
    crypto_source: request.source || null,
    crypto_strength: request.strength || null,
    crypto_limit:
      request.limit === DEFAULT_LIMIT ? null : request.limit || null,
    crypto_offset: request.offset || null,
  };
}
