import { type ComponentProps } from 'react';

import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';

import { AkIcon } from '@irene/ui/ak-icon';
import { cn } from '@irene/ui/cn';
import type { IconName } from '@irene/ui/icons/sets';

/** The mark, name and colour each platform is shown under. */
const PLATFORM_MARKS: Record<number, { icon: IconName; label: string; color: string }> = {
  [ENUMS.PLATFORM.ANDROID]: {
    icon: 'material-symbols:android',
    label: akMT('android'),
    color: 'text-android',
  },

  [ENUMS.PLATFORM.IOS]: {
    icon: 'fa-brands:apple',
    label: akMT('iOS'),
    color: 'text-ios',
  },

  [ENUMS.PLATFORM.WINDOWS]: {
    icon: 'material-symbols:desktop-windows',
    label: akMT('windows'),
    color: 'text-info',
  },
};

type AkPlatformIconProps = Omit<ComponentProps<typeof AkIcon>, 'name' | 'color'> & {
  platform: number;
};

/**
 * What an app was built for, as a mark rather than a word.
 *
 * Named for a screen reader, which cannot read an icon. Each platform is drawn
 * in the colour it is known by. A platform this build has no mark for draws
 * nothing rather than a blank square.
 *
 * @param props.platform - The platform, as the API numbers it.
 * @param props.className - Sizing and colour for the mark.
 */
function AkPlatformIcon({ platform, className, ...props }: AkPlatformIconProps) {
  const mark = PLATFORM_MARKS[platform];

  if (!mark) {
    return null;
  }

  return (
    <AkIcon
      data-slot="platform-icon"
      name={mark.icon}
      aria-label={mark.label}
      aria-hidden={false}
      role="img"
      className={cn('size-5.25', mark.color, className)}
      {...props}
    />
  );
}

export { AkPlatformIcon };
export type { AkPlatformIconProps };
