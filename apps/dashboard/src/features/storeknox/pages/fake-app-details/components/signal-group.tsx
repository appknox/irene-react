import { AkMessageTranslate } from '@irene/translations/ak-message-translate';
import { AkChip } from '@irene/ui/ak-chip';
import { AkDivider } from '@irene/ui/ak-divider';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';

import type {
  Signal,
  SignalGroup as SignalGroupData,
} from '@/features/storeknox/utils/fake-app-signals';

import { SignalResult } from './signal-result';

const BADGE_COLOR = { high: 'error', medium: 'warn', low: 'success' } as const;

interface SignalGroupProps {
  group: SignalGroupData;

  /** Whether the copy has been ignored, which greys the group out. */
  isIgnored: boolean;
  onSignalClick: (signal: Signal, groupTitle: string) => void;
}

/**
 * One group of the AI's findings: its title, description and badge, then a row per signal that
 * opens the signal's reasoning.
 *
 * @param props.group - The group built from the copy's scores.
 * @param props.isIgnored - Whether the copy has been ignored, which greys the group out.
 * @param props.onSignalClick - Called with the signal and the group's title when a row is pressed.
 */
export function SignalGroup({ group, isIgnored, onSignalClick }: Readonly<SignalGroupProps>) {
  return (
    <section
      className={cn(
        'flex w-full flex-col border border-border',
        isIgnored ? 'bg-fake-app-ignored' : 'bg-background'
      )}
      aria-label={group.title}
      data-test-sk-signal-group={group.id}
    >
      <div className="flex w-full items-center justify-between gap-2 p-5.25">
        <div className="flex flex-col gap-1">
          <AkTypography fontWeight="bold">{group.title}</AkTypography>

          <AkTypography color="textSecondary">{group.description}</AkTypography>
        </div>

        <AkChip
          variant="semi-filled"
          fontWeight="bold"
          color={BADGE_COLOR[group.badge.level]}
          label={group.badge.label}
          className="rounded-full px-1.75"
          data-test-sk-signal-group-badge
        />
      </div>

      <AkDivider color="dark" />

      <div className="flex w-full justify-between px-5.25 py-3.5">
        <AkTypography variant="body2" fontWeight="bold" className="uppercase">
          <AkMessageTranslate id="storeknox.fakeApps.signal" />
        </AkTypography>

        <AkTypography variant="body2" fontWeight="bold" className="pr-3.5 uppercase">
          <AkMessageTranslate id="storeknox.fakeApps.result" />
        </AkTypography>
      </div>

      {group.signals.map((signal) => (
        <div key={signal.rule}>
          <AkDivider color="dark" />

          <button
            type="button"
            className="
              flex min-h-12 w-full cursor-pointer items-center justify-between px-5.25 text-left
              hover:bg-hover-light
            "
            onClick={() => onSignalClick(signal, group.title)}
            data-test-sk-signal-row={signal.rule}
          >
            <AkTypography tag="span">{signal.title}</AkTypography>

            <span className="flex items-center gap-1.75">
              <SignalResult signal={signal} />

              <AkIcon name="material-symbols:chevron-right" className="size-4" />
            </span>
          </button>
        </div>
      ))}
    </section>
  );
}
