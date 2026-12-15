import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ENUMS } from '@irene/enums';
import { AkPlatformIcon } from '@irene/ui/ak-platform-icon';

const platformIcon = () => document.querySelector('[data-slot="platform-icon"]');

describe('AkPlatformIcon', () => {
  it('names the platform for a screen reader', () => {
    render(<AkPlatformIcon platform={ENUMS.PLATFORM.ANDROID} />);

    expect(screen.getByRole('img', { name: 'Android' })).toBeInTheDocument();
  });

  it('draws Android in its own colour', () => {
    render(<AkPlatformIcon platform={ENUMS.PLATFORM.ANDROID} />);

    expect(platformIcon()).toHaveClass('text-android');
  });

  it('draws iOS in its own colour', () => {
    render(<AkPlatformIcon platform={ENUMS.PLATFORM.IOS} />);

    expect(screen.getByRole('img', { name: 'iOS' })).toHaveClass('text-ios');
  });

  it('draws Windows in its own colour', () => {
    render(<AkPlatformIcon platform={ENUMS.PLATFORM.WINDOWS} />);

    expect(screen.getByRole('img', { name: 'Windows' })).toHaveClass('text-info');
  });

  it('renders nothing for a platform it has no mark for', () => {
    render(<AkPlatformIcon platform={ENUMS.PLATFORM.BLACKBERRY} />);

    expect(platformIcon()).not.toBeInTheDocument();
  });

  it('takes a size from the caller', () => {
    render(<AkPlatformIcon platform={ENUMS.PLATFORM.ANDROID} className="size-4" />);

    expect(platformIcon()).toHaveClass('size-4');
  });
});
