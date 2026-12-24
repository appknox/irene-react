import { describe, expect, it } from 'vitest';
import { reasoningSegments, tokenizeReasoning, type ReasoningSegment } from './reasoning';

const text = (value: string): ReasoningSegment => ({ kind: 'text', text: value });

const verdict = (name: string, raw: string): ReasoningSegment => ({
  kind: 'verdict',
  verdict: name,
  raw,
});

describe('tokenizeReasoning', () => {
  it.each([[null], [undefined], ['']])('has no segments for %j', (reasoning) => {
    expect(tokenizeReasoning(reasoning)).toEqual([]);
  });

  it.each([
    ['lower-case prose', 'The path is reachable from onCreate.'],
    ['a leading token that is no verdict', 'NOTE: check the build.'],
    ['verdict words inside other words', 'Unreachable and REACHABLEX code.'],
  ])('keeps %s whole', (_, reasoning) => {
    expect(tokenizeReasoning(reasoning)).toEqual([text(reasoning)]);
  });

  it.each([
    [
      'POTENTIALLY_REACHABLE: The call is dynamic.',
      'POTENTIALLY_REACHABLE',
      ' The call is dynamic.',
    ],
    ['CONDITION_MET. The flag is set.', 'CONDITION_MET', ' The flag is set.'],
  ])('takes a leading verdict with its punctuation from %s', (reasoning, name, rest) => {
    expect(tokenizeReasoning(reasoning)).toEqual([verdict(name, name), text(rest)]);
  });

  it('finds every verdict and keeps the words around each', () => {
    const segments = tokenizeReasoning(
      'That leaves the result INCONCLUSIVE. It is Reachable only if loaded, ' +
        'but Potentially Reachable once the plugin loads; Inconclusive for now.'
    );

    expect(segments).toEqual([
      text('That leaves the result '),
      verdict('UNKNOWN', 'INCONCLUSIVE'),
      text('. It is '),
      verdict('REACHABLE', 'Reachable'),
      text(' only if loaded, but '),
      verdict('POTENTIALLY_REACHABLE', 'Potentially Reachable'),
      text(' once the plugin loads; '),
      verdict('UNKNOWN', 'Inconclusive'),
      text(' for now.'),
    ]);
  });

  it('never splits a longer verdict into a shorter one', () => {
    expect(
      tokenizeReasoning('CONFIRMED_REACHABLE vs NOT_REACHABLE vs Not reachable vs NO_PATH_FOUND')
    ).toEqual([
      verdict('CONFIRMED_REACHABLE', 'CONFIRMED_REACHABLE'),
      text(' vs '),
      verdict('NO_PATH_FOUND', 'NOT_REACHABLE'),
      text(' vs '),
      verdict('NO_PATH_FOUND', 'Not reachable'),
      text(' vs '),
      verdict('NO_PATH_FOUND', 'NO_PATH_FOUND'),
    ]);
  });

  it('reads a negated verdict as not reachable, and the lower-case one as prose', () => {
    expect(tokenizeReasoning('It is not Reachable, and not reachable.')).toEqual([
      text('It is '),
      verdict('NO_PATH_FOUND', 'not Reachable'),
      text(', and not reachable.'),
    ]);
  });

  it('keeps a verdict word inside a title-cased name as prose', () => {
    const title =
      'Denial of Service via Reachable Assertion in PUBLISH packet parsing. ' +
      'The code is absent, so the finding is ';

    expect(tokenizeReasoning(`${title}Inconclusive.`)).toEqual([
      text(title),
      verdict('UNKNOWN', 'Inconclusive'),
      text('.'),
    ]);
  });

  it('keeps markup as text', () => {
    expect(tokenizeReasoning('<b>Reachable</b>')).toEqual([
      text('<b>'),
      verdict('REACHABLE', 'Reachable'),
      text('</b>'),
    ]);
  });
});

describe('reasoningSegments', () => {
  it('drops a full stop left alone after a closing verdict', () => {
    expect(reasoningSegments('The result is INCONCLUSIVE.')).toEqual([
      text('The result is '),
      verdict('UNKNOWN', 'INCONCLUSIVE'),
    ]);
  });

  it('keeps the words after a closing verdict, and a lone full stop after no verdict', () => {
    expect(reasoningSegments('It is INCONCLUSIVE here.')).toHaveLength(3);
    expect(reasoningSegments('.')).toEqual([text('.')]);
  });
});
