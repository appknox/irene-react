import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';

import { AkAccordion } from '@irene/ui/ak-accordion';
import { AkTypography } from '@irene/ui/ak-typography';
import { StorySection } from '@irene/ui/story-layout';

const VARIANTS = ['primary', 'secondary', 'light'] as const;

/** What sits under a bar, drawn the way irene's own stories draw it. */
function Content({ children = 'This is an accordion content' }: Readonly<{ children?: string }>) {
  return (
    <div className="m-2 bg-neutral-700 p-3">
      <AkTypography variant="subtitle1" className="text-white">
        {children}
      </AkTypography>
    </div>
  );
}

const meta = {
  title: 'Components/AkAccordion',
  component: AkAccordion,
  tags: ['autodocs'],
  argTypes: {
    variant: { control: 'inline-radio', options: VARIANTS },
    disabled: { control: 'boolean' },
    summaryText: { control: 'text' },
  },
  args: {
    summaryText: 'Experiment Summary Text',
    variant: 'secondary',
    disabled: false,
    children: <Content />,
  },
} satisfies Meta<typeof AkAccordion>;

export default meta;

type Story = StoryObj<typeof meta>;

/** One section, opened and shut by pressing its bar. */
export const Playground: Story = {};

/** The three bars irene draws, and the disabled one, which is drawn as the secondary bar. */
export const Variants: Story = {
  render: (args) => (
    <div className="flex w-full flex-col gap-8">
      {VARIANTS.map((variant) => (
        <StorySection key={variant} title={variant}>
          <AkAccordion {...args} variant={variant} summaryText={`${variant} — summary text`} />
        </StorySection>
      ))}

      <StorySection title="disabled">
        <AkAccordion {...args} disabled summaryText="Disabled — summary text" />
      </StorySection>
    </div>
  ),
};

/** Open to begin with, for a section whose content is the point of the page. */
export const OpenToBeginWith: Story = {
  args: { defaultExpanded: true },
};

/** Held by the caller, as a screen holds it. */
export const Controlled: Story = {
  render: function ControlledAccordion(args) {
    const [isExpanded, setIsExpanded] = useState(false);

    return (
      <div className="flex w-full flex-col gap-4">
        <AkAccordion {...args} isExpanded={isExpanded} onExpandedChange={setIsExpanded}>
          <Content />
        </AkAccordion>

        <AkTypography color="textSecondary">{isExpanded ? 'Open' : 'Shut'}</AkTypography>
      </div>
    );
  },
};
