/** A run of a reasoning paragraph: prose, or a verdict and the words that named it. */
export type ReasoningSegment =
  { kind: 'text'; text: string } | { kind: 'verdict'; verdict: string; raw: string };

/** The verdict each phrase stands for, spelled in capitals and underscores. */
const PHRASE_VERDICTS: Record<string, string | undefined> = {
  REACHABLE: 'REACHABLE',
  CONFIRMED_REACHABLE: 'CONFIRMED_REACHABLE',
  POTENTIALLY_REACHABLE: 'POTENTIALLY_REACHABLE',
  NOT_REACHABLE: 'NO_PATH_FOUND',
  NO_PATH_FOUND: 'NO_PATH_FOUND',
  INCONCLUSIVE: 'UNKNOWN',
  CONDITION_MET: 'CONDITION_MET',
  CONDITION_POSSIBLY_MET: 'CONDITION_POSSIBLY_MET',
  CONDITION_NOT_MET: 'CONDITION_NOT_MET',
  UNKNOWN: 'UNKNOWN',
  UNSUPPORTED: 'UNSUPPORTED',
};

const LEADING_TOKEN = /^([A-Z][A-Z_]{3,})[.:](?=\s|$)/;

/* A capitalised word after a verdict makes both part of a name, such as "Reachable Assertion". */
const NOT_IN_A_NAME = String.raw`(?!\s+[A-Z])`;

/* Case matters: "reachable" in plain English is prose. A longer phrase comes before a shorter one. */
const INLINE_VERDICT = [
  String.raw`\b(?:(?:CONFIRMED|POTENTIALLY|NOT|[Nn]ot)[_ ])?REACHABLE\b`,
  String.raw`\bNO[_ ]PATH[_ ]FOUND\b`,
  String.raw`\bINCONCLUSIVE\b`,
  String.raw`\b(?:[Pp]otentially|[Nn]ot) Reachable\b${NOT_IN_A_NAME}`,
  String.raw`\b(?:Potentially|Not) reachable\b${NOT_IN_A_NAME}`,
  String.raw`\bReachable\b${NOT_IN_A_NAME}`,
  String.raw`\bInconclusive\b${NOT_IN_A_NAME}`,
].join('|');

const phraseVerdict = (raw: string) => PHRASE_VERDICTS[raw.toUpperCase().replaceAll(/\s+/g, '_')];

const verdictSegment = (raw: string): ReasoningSegment => ({
  kind: 'verdict',
  verdict: phraseVerdict(raw) ?? 'UNKNOWN',
  raw,
});

/** The verdicts inside a paragraph, with the prose around them as it was written. */
function splitInlineVerdicts(text: string): ReasoningSegment[] {
  const segments: ReasoningSegment[] = [];
  let cursor = 0;

  for (const { 0: raw, index } of text.matchAll(new RegExp(INLINE_VERDICT, 'g'))) {
    segments.push({ kind: 'text', text: text.slice(cursor, index) }, verdictSegment(raw));
    cursor = index + raw.length;
  }

  segments.push({ kind: 'text', text: text.slice(cursor) });

  return segments.filter((segment) => segment.kind === 'verdict' || segment.text !== '');
}

/**
 * Splits a reasoning paragraph into prose and the verdicts it names. A raw
 * verdict at its start is taken together with its colon or full stop.
 *
 * @param reasoning - The paragraph as the engine wrote it.
 */
export function tokenizeReasoning(reasoning?: string | null): ReasoningSegment[] {
  if (!reasoning) {
    return [];
  }

  const [token = '', raw = ''] = LEADING_TOKEN.exec(reasoning) ?? [];

  if (!phraseVerdict(raw)) {
    return splitInlineVerdicts(reasoning);
  }

  return [verdictSegment(raw), ...splitInlineVerdicts(reasoning.slice(token.length))];
}

/**
 * The runs as they are drawn. A verdict is drawn as a pill, so a full stop
 * left alone after a closing one is dropped.
 *
 * @param reasoning - The paragraph as the engine wrote it.
 */
export function reasoningSegments(reasoning?: string | null): ReasoningSegment[] {
  const segments = tokenizeReasoning(reasoning);
  const last = segments.at(-1);

  const endsInLoneStop =
    last?.kind === 'text' && last.text.trim() === '.' && segments.at(-2)?.kind === 'verdict';

  return endsInLoneStop ? segments.slice(0, -1) : segments;
}
