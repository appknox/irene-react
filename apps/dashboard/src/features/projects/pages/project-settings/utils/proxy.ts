import { akMT } from '@irene/translations/intl';

/** The range a TCP port may take. */
const PORT_RANGE = { lowest: 1, highest: 65535 };

/**
 * Checks a proxy before it is saved.
 *
 * A host and a port are each required once the other is given, and the port has
 * to be a port. Both empty is not an error: that is how the proxy is removed,
 * and the caller handles it before asking.
 *
 * @param host - The host as typed.
 * @param port - The port as typed.
 * @returns What is wrong with it, or nothing where it may be saved.
 */
export function proxyValidationError(host: string, port: string): string | undefined {
  const trimmedHost = host.trim();
  const trimmedPort = port.trim();

  if (trimmedHost === '') {
    return akMT('proxyHostRequired');
  }

  if (trimmedPort === '') {
    return akMT('proxyPortRequired');
  }

  const portNumber = Number(trimmedPort);
  const isWholePort = Number.isInteger(portNumber);

  if (!isWholePort || portNumber < PORT_RANGE.lowest || portNumber > PORT_RANGE.highest) {
    return akMT('proxyPortRange');
  }

  return undefined;
}
