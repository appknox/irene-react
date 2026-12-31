import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';
import { AkPlatformIcon } from '@irene/ui/ak-platform-icon';
import { AkTypography } from '@irene/ui/ak-typography';
import { RaspTag } from '@/features/rasp/components/rasp-status-chip';

/** How the design system numbers the platforms rasp-api names. */
const PLATFORM_NUMBERS = new Map<string, number>([
  ['android', ENUMS.PLATFORM.ANDROID],
  ['ios', ENUMS.PLATFORM.IOS],
]);

/** Stands for a value the app does not have, or that rasp-api does not send yet. */
export const NoValue = () => (
  <AkTypography tag="span" color="textSecondary">
    {akMT('rasp.common.none')}
  </AkTypography>
);

/** The platform's mark in a square, or its name when the design system has no mark for it. */
export function PlatformCell({ platform }: Readonly<{ platform: string }>) {
  const number = PLATFORM_NUMBERS.get(platform);

  if (number === undefined) {
    return <RaspTag label={platform} />;
  }

  return (
    <span className="flex size-10 items-center justify-center rounded-md border border-border">
      <AkPlatformIcon platform={number} />
    </span>
  );
}

/** The app's icon, or the first letter of its name on black. */
export function AppIcon({ iconUrl, name }: Readonly<{ iconUrl: string | null; name: string }>) {
  return iconUrl ? (
    <img src={iconUrl} alt="" className="size-10 shrink-0 rounded-md" />
  ) : (
    <span
      aria-hidden
      className="
        flex size-10 shrink-0 items-center justify-center rounded-md bg-black font-semibold
        text-white
      "
      data-test-rasp-app-letter
    >
      {name.charAt(0).toUpperCase()}
    </span>
  );
}
