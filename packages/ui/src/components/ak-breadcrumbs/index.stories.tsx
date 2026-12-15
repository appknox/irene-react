import type { Meta, StoryObj } from '@storybook/react-vite';

import { AkBreadcrumbs, type AkBreadcrumb } from '@irene/ui/ak-breadcrumbs';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkLink } from '@irene/ui/ak-link';
import { StorySection } from '@irene/ui/story-layout';

/* The caller passes the element that navigates: here a plain anchor, in an app a router link. */
const TRAIL: AkBreadcrumb[] = [
  { title: 'Projects', link: <AkLink href="#projects">Projects</AkLink> },
  { title: 'DVIA', link: <AkLink href="#dvia">DVIA</AkLink> },
  { title: 'Version 3.1.4' },
];

const meta = {
  title: 'Components/AkBreadcrumbs',
  component: AkBreadcrumbs,
  tags: ['autodocs'],
  args: { items: TRAIL },
} satisfies Meta<typeof AkBreadcrumbs>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The trail above a page: every step a link but the one being read. */
export const Playground: Story = {};

/** What stands between two steps, where a slash is not what the design asks for. */
export const Separators: Story = {
  render: (args) => (
    <div className="flex w-full flex-col gap-8">
      <StorySection title="A slash, the default">
        <AkBreadcrumbs {...args} />
      </StorySection>

      <StorySection title="A chevron">
        <AkBreadcrumbs
          {...args}
          separator={<AkIcon name="material-symbols:chevron-right" className="size-4" />}
        />
      </StorySection>

      <StorySection title="A word">
        <AkBreadcrumbs {...args} separator="in" />
      </StorySection>
    </div>
  ),
};

/** One step is the page itself, which carries no link and nothing beside it. */
export const OneStep: Story = {
  args: { items: [{ title: 'Projects' }] },
};

/**
 * A step with no link reads as plain text rather than as the page: the trail
 * still says where the page sits when a level of it cannot be opened.
 */
export const AStepThatIsNotALink: Story = {
  args: {
    items: [
      { title: 'Organization', link: <AkLink href="#organization">Organization</AkLink> },
      { title: 'Archived' },
      { title: 'Platform' },
    ],
  },
};
