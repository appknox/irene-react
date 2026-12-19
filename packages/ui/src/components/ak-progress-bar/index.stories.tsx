import type { Meta, StoryObj } from '@storybook/react-vite';
import { AkProgressBar } from '@irene/ui/ak-progress-bar';

const meta = {
  title: 'Components/AkProgressBar',
  component: AkProgressBar,
  tags: ['autodocs'],
  argTypes: { label: { control: 'text' } },
  args: {
    label: 'Test results',
    className: 'max-w-100',
    segments: [
      { key: 'failed', count: 2, className: 'bg-danger' },
      { key: 'passed', count: 6, className: 'bg-success' },
      { key: 'untested', count: 2, className: 'bg-background-subtle' },
    ],
  },
} satisfies Meta<typeof AkProgressBar>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** Segments without a share split the width in proportion to their counts. */
export const ByCount: Story = {
  args: {
    segments: [
      { key: 'failed', count: 1, className: 'bg-danger' },
      { key: 'passed', count: 3, className: 'bg-success' },
    ],
  },
};

/** A share takes its percent; the counts split what is left. */
export const WithShare: Story = {
  args: {
    segments: [
      { key: 'loading', share: 40, striped: true, className: 'bg-info' },
      { key: 'failed', count: 1, className: 'bg-danger' },
      { key: 'passed', count: 3, className: 'bg-success' },
    ],
  },
};

/** A striped segment moves, for a part of the total that is still being worked out. */
export const Striped: Story = {
  args: {
    segments: [
      { key: 'passed', count: 5, className: 'bg-success' },
      { key: 'loading', count: 5, striped: true, className: 'bg-info' },
    ],
  },
};

/** The caller sets the height and the width. */
export const Sizes: Story = {
  render: (args) => (
    <div className="flex flex-col gap-4">
      <AkProgressBar {...args} className="h-1 max-w-70" />

      <AkProgressBar {...args} className="h-3 max-w-100" />
    </div>
  ),
};
