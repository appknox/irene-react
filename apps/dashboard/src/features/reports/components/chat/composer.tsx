import type { KeyboardEvent, Ref } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { AkTextarea } from '@irene/ui/ak-textarea';
import { cn } from '@irene/ui/cn';

import { AiMark } from '@/features/reports/components/chat/ai-mark';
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

/** What the footer hint reads from: whether a stop is pending, the button is Stop, and a turn runs. */
interface HintState {
  isStopping: boolean;
  showsStop: boolean;
  isRunning: boolean;
}

/**
 * Picks the footer hint for what the keyboard does now, a pending stop taking precedence over the
 * Stop button, and that over queueing behind a running turn.
 *
 * @param state - Whether a stop is pending, the button is Stop, and a turn runs.
 * @returns The hint text.
 */
function composerHint({ isStopping, showsStop, isRunning }: HintState) {
  if (isStopping) {
    return akMT('reportModule.chat.stopping');
  }

  if (showsStop) {
    return akMT('reportModule.chat.composer.hintStop');
  }

  if (isRunning) {
    return akMT('reportModule.chat.composer.hintRunning');
  }

  return akMT('reportModule.chat.composer.hintIdle');
}

/**
 * Colours the character count: red once the limit is reached, bold within 40 of it.
 *
 * @param left - Characters left before the limit.
 * @returns The count's tone classes.
 */
function countTone(left: number) {
  if (left <= 0) {
    return cn('font-semibold text-danger');
  }

  if (left <= 40) {
    return cn('font-semibold text-foreground');
  }

  return cn('text-neutral-600');
}

interface StopButtonProps {
  isStopping: boolean;
  onStop: () => void;
}

/**
 * The button that stops the running turn, waiting once Stop was asked for.
 *
 * @param props.isStopping - Whether Stop was asked for the running turn.
 * @param props.onStop - Stops the running turn.
 */
function StopButton({ isStopping, onStop }: Readonly<StopButtonProps>) {
  return (
    <AkIconButton
      aria-label={isStopping ? akMT('reportModule.chat.stopping') : akMT('reportModule.chat.stop')}
      title={
        isStopping
          ? akMT('reportModule.chat.stopping')
          : akMT('reportModule.chat.composer.stopTitle')
      }
      disabled={isStopping}
      className="
        size-9 rounded-full border border-neutral-300 bg-background p-0 text-foreground
        hover:bg-neutral-100
        focus-visible:ring-2 focus-visible:ring-primary
        disabled:pointer-events-auto disabled:cursor-not-allowed disabled:bg-background
        disabled:text-foreground disabled:opacity-50
      "
      onClick={onStop}
      data-test-composer-stop
    >
      <span aria-hidden className="size-2.25 rounded-xs bg-current" />
    </AkIconButton>
  );
}

interface SendButtonProps {
  hasText: boolean;
  canSubmit: boolean;
  onSubmit: () => void;
}

/**
 * The button that sends the message, or queues it behind a running turn.
 *
 * @param props.hasText - Whether a sendable message is typed, which picks the tooltip.
 * @param props.canSubmit - Whether the message can leave the box now.
 * @param props.onSubmit - Sends or queues the message.
 */
function SendButton({ hasText, canSubmit, onSubmit }: Readonly<SendButtonProps>) {
  return (
    <AkIconButton
      aria-label={akMT('reportModule.chat.composer.send')}
      title={
        hasText
          ? akMT('reportModule.chat.composer.sendTitle')
          : akMT('reportModule.chat.composer.sendEmptyTitle')
      }
      disabled={!canSubmit}
      className="
        size-9 rounded-full bg-primary p-0 text-white
        hover:bg-primary-hover
        focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2
        disabled:pointer-events-auto disabled:cursor-not-allowed disabled:bg-neutral-400
        disabled:text-white
        [&_svg]:size-4.5
      "
      onClick={onSubmit}
      data-test-composer-send
    >
      <AkIcon name="lucide:arrow-up" />
    </AkIconButton>
  );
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
  const hint = composerHint({ isStopping, showsStop, isRunning });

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
              focus-within:border-primary focus-within:shadow-26
            `,
            isRunning
              ? 'border-neutral-200 shadow-22'
              : 'border-neutral-300 shadow-22 hover:border-neutral-400'
          )}
        >
          <div
            className={cn(
              'flex items-start gap-3',
              centered ? 'px-5 pt-4.5 pb-2' : 'px-4 pt-3.5 pb-1.5'
            )}
          >
            <AiMark size={18} className="mt-0.5" />

            <AkTextarea
              ref={inputRef}
              value={value}
              rows={1}
              variant="plain"
              autosize
              // The page exists to ask a question, so typing can start at once.
              autoFocus
              aria-label={akMT('reportModule.chat.composer.label')}
              placeholder={
                centered
                  ? akMT('reportModule.chat.composer.placeholderFirst')
                  : akMT('reportModule.chat.composer.placeholder')
              }
              wrapperClassName="min-w-0 flex-1"
              className={cn(
                'block max-h-60 leading-5.5 text-foreground placeholder:text-neutral-600',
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
                className={cn('text-base leading-5 tabular-nums', countTone(left))}
                data-test-composer-count
              >
                {akMT('reportModule.chat.composer.count', {
                  count: value.length,
                  max: PROMPT_MAX_LENGTH,
                })}
              </span>

              {showsStop ? (
                <StopButton isStopping={isStopping} onStop={onStop} />
              ) : (
                <SendButton hasText={hasText} canSubmit={canSubmit} onSubmit={submit} />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
