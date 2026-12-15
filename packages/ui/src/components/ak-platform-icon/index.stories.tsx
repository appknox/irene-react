import type { Meta, StoryObj } from '@storybook/react-vite';

import { ENUMS } from '@irene/enums';
import { AkPlatformIcon } from '@irene/ui/ak-platform-icon';
import { StorySection } from '@irene/ui/story-layout';

const meta = {
  title: 'Components/AkPlatformIcon',
  component: AkPlatformIcon,
  tags: ['autodocs'],
  argTypes: {
    platform: {
      control: 'inline-radio',
      options: [ENUMS.PLATFORM.ANDROID, ENUMS.PLATFORM.IOS, ENUMS.PLATFORM.WINDOWS],
    },
  },
  args: { platform: ENUMS.PLATFORM.ANDROID },
} satisfies Meta<typeof AkPlatformIcon>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** Every platform that has a mark. */
export const Platforms: Story = {
  render: () => (
    <StorySection title="Platforms">
      <div className="flex items-center gap-4">
        <AkPlatformIcon platform={ENUMS.PLATFORM.ANDROID} />

        <AkPlatformIcon platform={ENUMS.PLATFORM.IOS} />

        <AkPlatformIcon platform={ENUMS.PLATFORM.WINDOWS} />
      </div>
    </StorySection>
  ),
};

/** The mark takes whatever size the caller gives it. */
export const Sizes: Story = {
  render: () => (
    <StorySection title="Sizes">
      <div className="flex items-center gap-4">
        <AkPlatformIcon platform={ENUMS.PLATFORM.ANDROID} className="size-4" />

        <AkPlatformIcon platform={ENUMS.PLATFORM.ANDROID} />

        <AkPlatformIcon platform={ENUMS.PLATFORM.ANDROID} className="size-8" />
      </div>
    </StorySection>
  ),
};
