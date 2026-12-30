/** Where this app remembers that the organization has asked for the SBOM feature. */
export const SBOM_REQUEST_KEY = 'irene:sbom-request';

/** Where the host's file report drawer remembers the same request, and reads whether it was made. */
export const HOST_SBOM_REQUEST_KEY = 'sbomRequest';

const REQUEST_KEYS = [SBOM_REQUEST_KEY, HOST_SBOM_REQUEST_KEY];

const REQUESTED = 'true';

/** Whether the browser refused its storage, by its settings or because it is full. */
const isStorageDenied = (error: unknown) => error instanceof DOMException;

/**
 * Whether the SBOM feature has already been asked for from this browser, on the upselling page or
 * in the host's file report drawer. The server keeps nothing to read back.
 *
 * @returns Whether it was asked for; false where the browser denies its storage.
 */
export function hasRequestedSbom(): boolean {
  try {
    return REQUEST_KEYS.some((key) => window.localStorage.getItem(key) === REQUESTED);
  } catch (error) {
    if (isStorageDenied(error)) {
      return false;
    }

    throw error;
  }
}

/**
 * Remembers that the SBOM feature was asked for, for this page and for the host's file report
 * drawer. A browser that denies its storage remembers nothing.
 */
export function rememberSbomRequest(): void {
  try {
    REQUEST_KEYS.forEach((key) => window.localStorage.setItem(key, REQUESTED));
  } catch (error) {
    if (!isStorageDenied(error)) {
      throw error;
    }
  }
}
