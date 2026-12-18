import { useCallback, useRef, useState } from 'react';

import {
  RaspService,
  type ApiRaspAssistantAnswer,
  type ApiRaspAssistantIntent,
} from '@irene/api/services/rasp';

import {
  RASP_ASSISTANT_MAX_QUESTION,
  raspAssistantIntentOf,
  raspAssistantScopeOf,
} from '@/features/rasp/pages/assistant/utils';

import { useRaspMe } from '@/features/rasp/hooks/use-rasp-me';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';

/** One question and how it was met. */
export type RaspAssistantTurn = { id: number; question: string } & (
  | { status: 'reading' }
  | { status: 'answered'; answer: ApiRaspAssistantAnswer }
  | { status: 'outOfScope' }
  | { status: 'roleCannot' }
  | { status: 'failed'; error: unknown }
);

/**
 * The language the assistant is asked to answer in. rasp-api answers in
 * English and German, the console in English and Japanese, so every question
 * is asked in English.
 */
const ASSISTANT_LOCALE = 'en';

/**
 * A conversation with the assistant: the questions asked, each answer or why
 * there is none, whether one is being read, and the two things a member does.
 *
 * One question is read at a time. A question that is not one of the three
 * aggregate questions, or that the member's role cannot read, is met with a
 * sentence and never sent. Starting a new chat drops whatever is still being
 * read, so a late answer never lands in the new one.
 *
 * @returns The turns, whether one is being read, `ask` and `reset`.
 */
export function useRaspAssistantConversation() {
  const organizationId = useRaspOrganizationId();
  const { data: me } = useRaspMe();
  const [turns, setTurns] = useState<RaspAssistantTurn[]>([]);
  const [isBusy, setIsBusy] = useState(false);

  const nextId = useRef(0);
  const generation = useRef(0);
  const inFlight = useRef(false);

  const settle = (id: number, turn: RaspAssistantTurn) =>
    setTurns((rows) => rows.map((row) => (row.id === id ? turn : row)));

  const reset = useCallback(() => {
    generation.current += 1;
    inFlight.current = false;
    setTurns([]);
    setIsBusy(false);
  }, []);

  const ask = async (typed: string, chosen?: ApiRaspAssistantIntent) => {
    const question = typed.trim().slice(0, RASP_ASSISTANT_MAX_QUESTION);

    if (inFlight.current || !question) {
      return;
    }

    const id = (nextId.current += 1);
    const intent = chosen ?? raspAssistantIntentOf(question);

    if (!intent) {
      setTurns((rows) => [...rows, { id, question, status: 'outOfScope' }]);

      return;
    }

    if (!me?.scopes.includes(raspAssistantScopeOf(intent))) {
      setTurns((rows) => [...rows, { id, question, status: 'roleCannot' }]);

      return;
    }

    const asked = generation.current;
    inFlight.current = true;
    setIsBusy(true);
    setTurns((rows) => [...rows, { id, question, status: 'reading' }]);

    try {
      const answer = await RaspService.askAssistant(organizationId, intent, ASSISTANT_LOCALE);

      if (generation.current === asked) {
        settle(id, { id, question, status: 'answered', answer });
      }
    } catch (error) {
      if (generation.current === asked) {
        settle(id, { id, question, status: 'failed', error });
      }
    } finally {
      if (generation.current === asked) {
        inFlight.current = false;
        setIsBusy(false);
      }
    }
  };

  return { turns, isBusy, ask, reset };
}
