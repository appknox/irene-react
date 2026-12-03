import type { KeyboardEvent, Ref } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import { AkTypography } from '@irene/ui/ak-typography';

import { PROMPT_MAX_LENGTH } from '@/features/reports/pages/generate/prompts';

/** How a message leaves the composer: as the next turn when Luna is idle, or queued after the running one. */
export type SubmitMode = 'send' | 'queue';

interface ComposerProps {
  value: string;
  onChange: (value: string) => void;
  /** The text box, so the page can focus it and place the cursor. */
  inputRef?: Ref<HTMLTextAreaElement>;
  /** Whether Luna is working. The box stays open; Enter then queues the message. */
  isRunning: boolean;
  /** Whether a message can be sent into the running turn, which it cannot before the turn has a conversation. */
  canPost: boolean;
  onSubmit: (mode: SubmitMode) => void;
  onStop: () => void;
}

/**
 * The message box, pinned under the conversation: up to 400 characters with a
 * running count.
 *
 * It is never disabled and has one button. Enter (or Cmd/Ctrl + Enter) sends
 * while Luna is idle and queues the message while it works; Shift + Enter breaks
 * the line. While it works with nothing typed, the button is Stop (and Esc stops
 * too); with text typed it is Send. A hint says how to steer the running turn
 * only while a turn runs.
 *
 * @param props.value - The message so far.
 * @param props.onChange - Receives the edited message.
 * @param props.inputRef - Gives the page the text box.
 * @param props.isRunning - Whether Luna is working.
 * @param props.canPost - Whether a message can be sent into the running turn.
 * @param props.onSubmit - Sends the message in a mode.
 * @param props.onStop - Stops the running turn.
 */
export function Composer({
  value,
  onChange,
  inputRef,
  isRunning,
  canPost,
  onSubmit,
  onStop,
}: Readonly<ComposerProps>) {
  const hasText = value.trim().length > 0 && value.length <= PROMPT_MAX_LENGTH;
  const canSubmit = hasText && (!isRunning || canPost);

  const submit = () => {
    if (canSubmit) {
      onSubmit(isRunning ? 'queue' : 'send');
    }
  };

  /* One button for the one thing the box can do now: stop a turn that is running while nothing is typed, otherwise send. */
  const showsStop = isRunning && value.trim() === '';

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Escape' && showsStop) {
      event.preventDefault();
      onStop();

      return;
    }

    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submit();
    }
  };

  return (
    <div
      className="bg-linear-to-b from-transparent to-background-subtle to-25% px-6 pt-2 pb-4"
      data-test-composer
    >
      <div className="mx-auto max-w-205">
        <div
          className="
            overflow-hidden rounded-2xl border border-border-strong bg-background shadow-xs
            focus-within:border-primary
          "
        >
          <textarea
            ref={inputRef}
            value={value}
            rows={2}
            // The page exists to ask a question, so typing can start at once.
            autoFocus
            aria-label={akMT('reportModule.chat.composer.label')}
            placeholder={akMT('reportModule.chat.composer.placeholder')}
            className="block w-full resize-none bg-transparent px-4 pt-3.5 text-base outline-none"
            onChange={(event) => onChange(event.target.value)}
            onKeyDown={onKeyDown}
            data-test-composer-input
          />

          <div className="flex items-center justify-between gap-3 py-1.5 pr-2.5 pl-4">
            <div className="flex min-w-0 flex-wrap items-center gap-x-3">
              <AkTypography
                variant="body3"
                color={value.length > PROMPT_MAX_LENGTH ? 'error' : 'textSecondary'}
                className="tabular-nums"
                data-test-composer-count
              >
                {akMT('reportModule.chat.composer.count', {
                  count: value.length,
                  max: PROMPT_MAX_LENGTH,
                })}
              </AkTypography>

              {isRunning && (
                <AkTypography
                  variant="body3"
                  color="textSecondary"
                  className="hidden sm:block"
                  data-test-composer-hint
                >
                  {akMT('reportModule.chat.composer.hintRunning')}
                </AkTypography>
              )}
            </div>

            {showsStop ? (
              <AkTooltip title={akMT('reportModule.chat.stop')}>
                <AkIconButton
                  variant="outlined"
                  className="size-8 rounded-full"
                  aria-label={akMT('reportModule.chat.stop')}
                  onClick={onStop}
                  data-test-composer-stop
                >
                  <AkIcon name="material-symbols:stop" />
                </AkIconButton>
              </AkTooltip>
            ) : (
              <AkIconButton
                aria-label={akMT('reportModule.chat.composer.send')}
                disabled={!canSubmit}
                className="
                  size-8 rounded-full bg-primary text-white
                  hover:bg-primary-hover
                  disabled:bg-disabled-button disabled:text-white
                "
                onClick={submit}
                data-test-composer-send
              >
                <AkIcon name="material-symbols:arrow-upward" />
              </AkIconButton>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
