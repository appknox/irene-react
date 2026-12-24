import { describe, expect, it } from 'vitest';
import { createSseParser, type SseMessage } from './sse';

const parse = (...chunks: string[]) => {
  const messages: SseMessage[] = [];
  const parser = createSseParser((message) => messages.push(message));

  chunks.forEach((chunk) => parser.push(chunk));

  return messages;
};

describe('createSseParser', () => {
  it('reads a message from its id, event and data lines', () => {
    expect(parse('id: 7\nevent: step\ndata: {"a":1}\n\n')).toEqual([
      { id: '7', event: 'step', data: '{"a":1}' },
    ]);
  });

  it('waits for a line that is split across chunks, and for a message split mid-event', () => {
    expect(
      parse('id: 7\nev', 'ent: step\nda', 'ta: {"a"', ':1}\n', '\nid: 8\nevent: reply\ndata: x\n\n')
    ).toEqual([
      { id: '7', event: 'step', data: '{"a":1}' },
      { id: '8', event: 'reply', data: 'x' },
    ]);
  });

  it('drops heartbeat comments, even between the lines of a message', () => {
    expect(parse(': ping\n\nid: 1\n: ping\nevent: state\ndata: {}\n\n: ping\n\n')).toEqual([
      { id: '1', event: 'state', data: '{}' },
    ]);
  });

  it('joins several data lines with newlines and takes CRLF line ends', () => {
    expect(parse('event: reply\r\ndata: one\r\ndata: two\r\n\r\n')).toEqual([
      { id: null, event: 'reply', data: 'one\ntwo' },
    ]);
  });

  it('drops a message with no data, and names one without an event "message"', () => {
    expect(parse('id: 3\n\n', 'data: hi\n\n')).toEqual([{ id: '3', event: 'message', data: 'hi' }]);
  });

  it('keeps a message that has not ended yet back', () => {
    expect(parse('event: step\ndata: x\n')).toEqual([]);
  });

  it('reads a field with no colon as empty, and keeps a value written without a space', () => {
    expect(parse('event:step\ndata\ndata:x\n\n')).toEqual([
      { id: null, event: 'step', data: '\nx' },
    ]);
  });

  it('ignores fields the format does not name, such as retry', () => {
    expect(parse('retry: 3000\nfoo: bar\ndata: kept\n\n')).toEqual([
      { id: null, event: 'message', data: 'kept' },
    ]);
  });
});
