/*
  A host, and nothing else: no scheme, no port, no path. The capture matches on
  the host alone, so anything carrying the rest of a URL would never match.
  Written as irene writes it, label by label.
*/
const HOST_PATTERN =
  /^(([a-zA-Z0-9]|[a-zA-Z0-9][a-zA-Z0-9-]*[a-zA-Z0-9])\.)*([A-Za-z0-9]|[A-Za-z0-9][A-Za-z0-9-]*[A-Za-z0-9])$/;

/**
 * Whether a filter names a host the API capture can match on.
 *
 * @param url - The filter as typed.
 * @returns Whether it is a host.
 */
export function isCapturableHost(url: string): boolean {
  return HOST_PATTERN.test(url);
}
