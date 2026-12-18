import { useEffect, useRef, useState, type FormEvent } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkAlert, AkAlertDescription } from '@irene/ui/ak-alert';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkInput } from '@irene/ui/ak-input';
import { AkLabel } from '@irene/ui/ak-label';
import { AkTypography } from '@irene/ui/ak-typography';

import {
  useRaspAssistantConversation,
  type RaspAssistantTurn,
} from '@/features/rasp/pages/assistant/hooks/use-assistant-conversation';

import {
  RASP_ASSISTANT_INTENTS,
  RASP_ASSISTANT_MAX_QUESTION,
} from '@/features/rasp/pages/assistant/utils';

import { RaspPanel, RaspPanelBody } from '@/features/rasp/components/rasp-panel';
import { useRaspMe } from '@/features/rasp/hooks/use-rasp-me';
import { raspRefusalText } from '@/features/rasp/utils/refusal';

import { RaspAssistantAnswerCard } from './answer-card';

/**
 * How one question was met: the answer, a line while it is read, or why there is none.
 *
 * @param props.turn - The question and its outcome.
 */
function TurnOutcome({ turn }: Readonly<{ turn: RaspAssistantTurn }>) {
  switch (turn.status) {
    case 'answered':
      return <RaspAssistantAnswerCard answer={turn.answer} />;

    case 'reading':
      return (
        <AkTypography role="status" variant="body2" color="textSecondary">
          {akMT('rasp.assistant.reading')}
        </AkTypography>
      );

    case 'failed':
      return (
        <AkAlert variant="error" data-test-rasp-assistant-failed>
          <AkAlertDescription>
            <span>{akMT('rasp.assistant.failed')}</span>

            <span>{raspRefusalText(turn.error)}</span>
          </AkAlertDescription>
        </AkAlert>
      );

    default:
      return (
        <AkAlert variant="warning" data-test-rasp-assistant-refusal={turn.status}>
          <AkAlertDescription>{akMT(`rasp.assistant.${turn.status}`)}</AkAlertDescription>
        </AkAlert>
      );
  }
}

/** What the transcript shows before the first question: what the assistant is for. */
function Welcome() {
  return (
    <div
      className="mx-auto flex max-w-130 flex-col items-center gap-2 py-10 text-center"
      data-test-rasp-assistant-welcome
    >
      <AkIcon name="material-symbols:auto-awesome" className="size-8 text-foreground-muted" />

      <AkTypography tag="h3" variant="subtitle1">
        {akMT('rasp.assistant.welcomeTitle')}
      </AkTypography>

      <AkTypography variant="body2" color="textSecondary">
        {akMT('rasp.assistant.welcomeText')}
      </AkTypography>
    </div>
  );
}

/**
 * A conversation with the assistant: the questions asked and their answers,
 * then the suggested questions and a field to type one.
 *
 * Only the suggestions the member's role can read are offered. One question is
 * read at a time; the transcript announces each answer as it arrives and keeps
 * the latest in view. A new chat starts over and drops what is still read.
 */
export function RaspAssistantConversation() {
  const { data: me } = useRaspMe();
  const { turns, isBusy, ask, reset } = useRaspAssistantConversation();
  const [draft, setDraft] = useState('');
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ block: 'nearest' });
  }, [turns.length]);

  const suggestions = RASP_ASSISTANT_INTENTS.filter(({ scope }) => me?.scopes.includes(scope));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setDraft('');
    void ask(draft);
  };

  return (
    <RaspPanel
      title={akMT('rasp.assistant.panelTitle')}
      note={me?.tenant}
      actions={
        <AkButton
          size="sm"
          variant="outlined"
          color="neutral"
          onClick={() => {
            reset();
            setDraft('');
          }}
          data-test-rasp-assistant-new-chat
        >
          <AkIcon name="material-symbols:add" />
          {akMT('rasp.assistant.newChat')}
        </AkButton>
      }
    >
      <div
        aria-live="polite"
        className="mx-auto flex w-full max-w-220 flex-col gap-6 p-6"
        data-test-rasp-assistant-transcript
      >
        {turns.length === 0 && <Welcome />}

        {turns.map((turn) => (
          <div key={turn.id} className="flex flex-col gap-4" data-test-rasp-assistant-turn>
            <AkTypography
              className="ml-auto max-w-[85%] rounded-lg bg-divider px-4 py-2"
              variant="body2"
              breakWord
              data-test-rasp-assistant-question
            >
              {turn.question}
            </AkTypography>

            <TurnOutcome turn={turn} />
          </div>
        ))}

        <div ref={end} />
      </div>

      <div className="border-t border-border">
        <RaspPanelBody>
          <div className="flex flex-wrap gap-2">
            {suggestions.map(({ intent }) => (
              <AkButton
                key={intent}
                size="sm"
                variant="outlined"
                color="neutral"
                disabled={isBusy}
                onClick={() => void ask(akMT(`rasp.assistant.suggestions.${intent}`), intent)}
                data-test-rasp-assistant-suggestion={intent}
              >
                {akMT(`rasp.assistant.suggestions.${intent}`)}
              </AkButton>
            ))}
          </div>

          <form onSubmit={submit} className="flex flex-col gap-1">
            <AkLabel htmlFor="rasp-assistant-prompt" size="small">
              {akMT('rasp.assistant.promptLabel')}
            </AkLabel>

            <div className="flex flex-wrap gap-2">
              <AkInput
                id="rasp-assistant-prompt"
                value={draft}
                maxLength={RASP_ASSISTANT_MAX_QUESTION}
                placeholder={akMT('rasp.assistant.promptPlaceholder')}
                wrapperClassName="min-w-0 flex-[1_1_320px]"
                onChange={(event) => setDraft(event.target.value)}
              />

              <AkButton type="submit" disabled={isBusy || !draft.trim()}>
                {akMT('rasp.assistant.ask')}
              </AkButton>
            </div>
          </form>

          <AkTypography variant="body2" color="textSecondary">
            {akMT('rasp.assistant.footnote')}
          </AkTypography>
        </RaspPanelBody>
      </div>
    </RaspPanel>
  );
}
