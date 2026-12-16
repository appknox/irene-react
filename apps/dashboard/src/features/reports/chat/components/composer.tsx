import type { KeyboardEvent, Ref } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { cn } from '@irene/ui/cn';

import { AiMark } from '@/features/reports/chat/components/ai-mark';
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
  /** Whether Stop was asked for the running turn: the button then waits, and Esc does nothing. */
  isStopping?: boolean;
  /** Where the box sits: pinned under the conversation, or in the middle of the empty page before the first message. */
  placement?: 'pinned' | 'centered';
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
 * @param props.isStopping - Whether Stop was asked for the running turn.
 * @param props.placement - Pinned under the conversation, or centered on the empty page.
 */
export function Composer({
  value,
  onChange,
  inputRef,
  isRunning,
  canPost,
  onSubmit,
  onStop,
  isStopping = false,
  placement = 'pinned',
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

      if (!isStopping) {
        onStop();
      }

      return;
    }

    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submit();
    }
  };

  /* The footer says what the keyboard does now: send, stop the running turn, or queue behind it. */
  const hint = isStopping
    ? akMT('reportModule.chat.stopping')
    : showsStop
      ? akMT('reportModule.chat.composer.hintStop')
      : isRunning
        ? akMT('reportModule.chat.composer.hintRunning')
        : akMT('reportModule.chat.composer.hintIdle');

  const left = PROMPT_MAX_LENGTH - value.length;
  const centered = placement === 'centered';

  return (
    <div
      className={cn(
        centered
          ? 'mt-7 w-full px-5 sm:px-8'
          : `animate-dock-in bg-background-subtle px-5 pt-2 pb-3 motion-reduce:animate-none sm:px-8`
      )}
      data-test-composer
    >
      <div className={cn('mx-auto', centered ? 'max-w-180' : 'max-w-205')}>
        <div
          className={cn(
            `
              overflow-hidden rounded-2xl border bg-background transition-[box-shadow,border-color]
              duration-200
              focus-within:border-primary
              focus-within:shadow-[0_6px_20px_rgba(0,0,0,0.08),0_0_0_3px_rgba(254,77,63,0.14)]
            `,
            isRunning
              ? 'border-neutral-200 shadow-[0_2px_8px_rgba(0,0,0,0.04)]'
              : `border-neutral-300 shadow-[0_4px_16px_rgba(0,0,0,0.06)] hover:border-neutral-400`
          )}
        >
          <div
            className={cn(
              'flex items-start gap-3',
              centered ? 'px-5 pt-4.5 pb-2' : 'px-4 pt-3.5 pb-1.5'
            )}
          >
            <AiMark size={18} className="mt-0.5" />

            <textarea
              ref={inputRef}
              value={value}
              rows={1}
              // The page exists to ask a question, so typing can start at once.
              autoFocus
              aria-label={akMT('reportModule.chat.composer.label')}
              placeholder={
                centered
                  ? akMT('reportModule.chat.composer.placeholderFirst')
                  : akMT('reportModule.chat.composer.placeholder')
              }
              className={cn(
                `
                  block field-sizing-content max-h-60 min-w-0 flex-1 resize-none bg-transparent p-0
                  text-base leading-5.5 text-foreground outline-none
                  placeholder:text-neutral-600
                `,
                centered ? 'min-h-18' : 'min-h-11'
              )}
              onChange={(event) => onChange(event.target.value)}
              onKeyDown={onKeyDown}
              data-test-composer-input
            />
          </div>

          <div
            className="
              flex min-h-13 items-center justify-between gap-3 border-t border-neutral-100
              bg-background-subtle py-2 pr-2.5 pl-4.5
            "
          >
            <span
              className="hidden min-w-0 text-base leading-5 text-neutral-600 sm:block"
              data-test-composer-hint
            >
              {hint}
            </span>

            <div className="ml-auto flex shrink-0 items-center gap-3">
              <span
                className={cn(
                  'text-base leading-5 tabular-nums',
                  left <= 0
                    ? 'font-semibold text-danger'
                    : left <= 40
                      ? 'font-semibold text-foreground'
                      : 'text-neutral-600'
                )}
                data-test-composer-count
              >
                {akMT('reportModule.chat.composer.count', {
                  count: value.length,
                  max: PROMPT_MAX_LENGTH,
                })}
              </span>

              {showsStop ? (
                <button
                  type="button"
                  aria-label={
                    isStopping ? akMT('reportModule.chat.stopping') : akMT('reportModule.chat.stop')
                  }
                  title={
                    isStopping
                      ? akMT('reportModule.chat.stopping')
                      : akMT('reportModule.chat.composer.stopTitle')
                  }
                  disabled={isStopping}
                  className="
                    flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full
                    border border-neutral-300 bg-background text-foreground
                    hover:bg-neutral-100
                    focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none
                    disabled:cursor-not-allowed disabled:opacity-50
                  "
                  onClick={onStop}
                  data-test-composer-stop
                >
                  <span aria-hidden className="size-2.25 rounded-xs bg-current" />
                </button>
              ) : (
                <button
                  type="button"
                  aria-label={akMT('reportModule.chat.composer.send')}
                  title={
                    hasText
                      ? akMT('reportModule.chat.composer.sendTitle')
                      : akMT('reportModule.chat.composer.sendEmptyTitle')
                  }
                  disabled={!canSubmit}
                  className="
                    flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full
                    bg-primary text-white transition-colors
                    hover:bg-primary-hover
                    focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2
                    focus-visible:outline-none
                    disabled:cursor-not-allowed disabled:bg-neutral-400
                  "
                  onClick={submit}
                  data-test-composer-send
                >
                  <AkIcon name="lucide:arrow-up" className="size-4.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
