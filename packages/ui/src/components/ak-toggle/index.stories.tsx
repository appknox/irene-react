import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';

import { AkToggle } from '@irene/ui/ak-toggle';
import { AkTypography } from '@irene/ui/ak-typography';
import { StorySection } from '@irene/ui/story-layout';

const SIZES = ['small', 'default', 'large'] as const;

const meta = {
  title: 'Components/AkToggle',
  component: AkToggle,
  tags: ['autodocs'],
  argTypes: {
    size: { control: 'inline-radio', options: SIZES },
    disabled: { control: 'boolean' },
  },
  args: { size: 'default', disabled: false, 'aria-label': 'Scan every new version' },
} satisfies Meta<typeof AkToggle>;

export default meta;

type Story = StoryObj<typeof meta>;

/** A setting that takes effect as it is moved. */
export const Playground: Story = {};

/** The three sizes, each on and off. */
export const Sizes: Story = {
  render: (args) => (
    <div className="flex w-full flex-col gap-8">
      {SIZES.map((size) => (
        <StorySection key={size} title={size}>
          <div className="flex items-center gap-6">
            <AkToggle {...args} size={size} defaultChecked aria-label={`${size}, on`} />

            <AkToggle {...args} size={size} aria-label={`${size}, off`} />
          </div>
        </StorySection>
      ))}
    </div>
  ),
};

/** A switch that cannot be moved, on either state. */
export const Disabled: Story = {
  render: (args) => (
    <div className="flex items-center gap-6">
      <AkToggle {...args} disabled defaultChecked aria-label="On, and fixed" />

      <AkToggle {...args} disabled aria-label="Off, and fixed" />
    </div>
  ),
};

/**
 * Beside what it governs, which is where a switch belongs: it acts at once
 * rather than on a later save, so it needs no form around it.
 */
export const WithALabel: Story = {
  render: function LabelledToggle(args) {
    const [isOn, setIsOn] = useState(true);

    return (
      <label className="flex items-center gap-3.5">
        <AkToggle {...args} checked={isOn} onCheckedChange={setIsOn} aria-label={undefined} />

        <AkTypography>Scan every new version</AkTypography>

        <AkTypography color="textSecondary">{isOn ? 'On' : 'Off'}</AkTypography>
      </label>
    );
  },
};
