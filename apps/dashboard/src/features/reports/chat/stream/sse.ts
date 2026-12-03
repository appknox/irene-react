/** One message of a server-sent events stream, once its lines are read. */
export interface SseMessage {
  id: string | null;
  event: string;
  data: string;
}

/**
 * A parser for the server-sent events format that takes text as it arrives, in
 * pieces that may end anywhere, mid-line or mid-event.
 *
 * Lines are `field: value`; a blank line ends a message; a line starting with a
 * colon is a comment, which is how a server keeps the connection alive, and is
 * dropped. Several `data` lines of one message join with newlines. A message
 * with no `data` is dropped, as the format has it.
 *
 * @param onMessage - Receives each complete message.
 * @returns `push` for the next piece of text.
 */
export function createSseParser(onMessage: (message: SseMessage) => void) {
  let buffer = '';
  let id: string | null = null;
  let event = '';
  let data: string[] = [];

  const flush = () => {
    if (data.length > 0) {
      onMessage({ id, event: event || 'message', data: data.join('\n') });
    }

    event = '';
    data = [];
  };

  const readLine = (line: string) => {
    if (line === '') {
      flush();

      return;
    }

    if (line.startsWith(':')) {
      return;
    }

    const colon = line.indexOf(':');
    const field = colon === -1 ? line : line.slice(0, colon);
    const raw = colon === -1 ? '' : line.slice(colon + 1);
    const value = raw.startsWith(' ') ? raw.slice(1) : raw;

    if (field === 'id') {
      id = value;
    } else if (field === 'event') {
      event = value;
    } else if (field === 'data') {
      data.push(value);
    }
  };

  return {
    push(text: string) {
      buffer += text;

      const lines = buffer.split(/\r\n|\r|\n/);

      /* The last piece has no line end yet, so it waits for the next chunk. */
      buffer = lines.pop() ?? '';
      lines.forEach(readLine);
    },
  };
}
