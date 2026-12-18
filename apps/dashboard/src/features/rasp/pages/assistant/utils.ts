import type { ApiRaspAssistantIntent } from '@irene/api/services/rasp';
import type { RaspScope } from '@/features/rasp/hooks/use-rasp-me';

/** The longest question the assistant takes, as rasp-api caps it. */
export const RASP_ASSISTANT_MAX_QUESTION = 300;

/** The three aggregate questions the assistant answers, each with the scope that reads it. */
export const RASP_ASSISTANT_INTENTS: { intent: ApiRaspAssistantIntent; scope: RaspScope }[] = [
  { intent: 'detection_trend', scope: 'events:read' },
  { intent: 'threat_family_mix', scope: 'events:read' },
  { intent: 'eval_evidence_mix', scope: 'eval:read' },
];

/**
 * The scope a question needs: the eval question reads the imported evals, every
 * other reads production events.
 *
 * @param intent - The question.
 * @returns The scope.
 */
export const raspAssistantScopeOf = (intent: ApiRaspAssistantIntent): RaspScope =>
  intent === 'eval_evidence_mix' ? 'eval:read' : 'events:read';

/** Words that ask for a record, a secret or a query, which the assistant never answers. */
const OUT_OF_SCOPE =
  /\b(select|insert|delete|update|drop|sql|tenant|password|token|secret|raw|payment|policy|device|install|event\s*id|case\s*id|run\s*id)\b/;

const EVAL_WORDS = /\b(eval|evidence|proof|bewert|nachweis)\b/;
const FAMILY_WORDS = /\b(famil\w*|categor\w*|kategor\w*|type|arten)\b/;
const TREND_WORDS = /\b(detect\w*|trend\w*|hour\w*|report\w*|erkenn\w*|stunden|meldungen)\b/;

/**
 * Reads which of the three aggregate questions a typed question asks, as the
 * console it replaces did. It is a convenience only: arbitrary text never
 * becomes a query, and rasp-api checks the intent again.
 *
 * @param question - The question as typed.
 * @returns The intent, or null when it asks for anything else.
 */
export function raspAssistantIntentOf(question: string): ApiRaspAssistantIntent | null {
  const text = question.trim().toLowerCase();

  if (!text || text.length > RASP_ASSISTANT_MAX_QUESTION || OUT_OF_SCOPE.test(text)) {
    return null;
  }

  if (EVAL_WORDS.test(text)) {
    return 'eval_evidence_mix';
  }

  if (FAMILY_WORDS.test(text)) {
    return 'threat_family_mix';
  }

  return TREND_WORDS.test(text) ? 'detection_trend' : null;
}
