import type { Meta, StoryObj } from '@storybook/react-vite';

import { AkAppIcon } from '@irene/ui/ak-app-icon';
import { StorySection } from '@irene/ui/story-layout';

const ICON = 'https://cdn.appknox.com/logos/appknox.png';

const meta = {
  title: 'Components/AkAppIcon',
  component: AkAppIcon,
  tags: ['autodocs'],
  argTypes: {
    shape: { control: 'inline-radio', options: ['square', 'round'] },
  },
  args: { src: ICON, alt: 'Appknox', shape: 'square', className: 'size-10' },
} satisfies Meta<typeof AkAppIcon>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** Both corners the icon is cut to. */
export const Shapes: Story = {
  render: () => (
    <StorySection title="Shapes">
      <div className="flex items-center gap-4">
        <AkAppIcon src={ICON} alt="Appknox" className="size-10" />

        <AkAppIcon src={ICON} alt="Appknox" shape="round" className="size-10" />
      </div>
    </StorySection>
  ),
};

/** An app with no icon, and one whose icon cannot be fetched, draw the same mark. */
export const Placeholder: Story = {
  render: () => (
    <StorySection title="Placeholder">
      <div className="flex items-center gap-4">
        <AkAppIcon src="" alt="An app with no icon" className="size-10" />

        <AkAppIcon src="" alt="An app with no icon" shape="round" className="size-10" />

        <AkAppIcon
          src=""
          alt="An app with no icon"
          placeholderIcon="bx:mobile-alt"
          className="size-10"
        />
      </div>
    </StorySection>
  ),
};

/** The listing borders and pads the icon; the card draws it plain. */
export const InContext: Story = {
  render: () => (
    <StorySection title="In context">
      <div className="flex items-center gap-4">
        <AkAppIcon src={ICON} alt="Appknox" className="size-10 border border-neutral-100 p-1.75" />

        <AkAppIcon src={ICON} alt="Appknox" className="size-11 rounded-sm" />
      </div>
    </StorySection>
  ),
};
