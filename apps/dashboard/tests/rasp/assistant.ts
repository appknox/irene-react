import { http, HttpResponse } from 'msw';

import { RaspEndpoints, type ApiRaspAssistantIntent } from '@irene/api/services/rasp';
import { buildRaspAssistantAnswer } from '@tests/factories/rasp-assistant';
import { raspUrl } from '@tests/rasp/common';
import { server } from '@tests/server';

/** The URL patterns the assistant asks, production events and the imported evals. */
export const RASP_ASSISTANT_URLS = {
  production: raspUrl(RaspEndpoints.assistantAsk('*', 'production')),
  evals: raspUrl(RaspEndpoints.assistantAsk('*', 'evals')),
};

/** One question as it reached the network. */
export interface RaspCapturedQuestion {
  url: string;
  body: unknown;
}

/**
 * Answers every question the assistant asks with a self-consistent answer to
 * the intent it was asked, recording each question.
 *
 * @returns The questions received, in order, and the answers given by intent.
 */
export function mockRaspAssistant() {
  const questions: RaspCapturedQuestion[] = [];
  const answers = new Map<ApiRaspAssistantIntent, ReturnType<typeof buildRaspAssistantAnswer>>();

  const answer = async ({ request }: { request: Request }) => {
    const body = (await request.json()) as { intent: ApiRaspAssistantIntent };
    const given = buildRaspAssistantAnswer(body.intent);

    questions.push({ url: request.url, body });
    answers.set(body.intent, given);

    return HttpResponse.json(given);
  };

  server.use(
    http.post(RASP_ASSISTANT_URLS.production, answer),
    http.post(RASP_ASSISTANT_URLS.evals, answer)
  );

  return { questions, answers };
}
