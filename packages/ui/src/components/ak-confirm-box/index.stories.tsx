import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';

import { AkButton } from '@irene/ui/ak-button';
import { AkConfirmBox } from '@irene/ui/ak-confirm-box';
import { AkTypography } from '@irene/ui/ak-typography';

const meta = {
  title: 'Components/AkConfirmBox',
  component: AkConfirmBox,
  tags: ['autodocs'],
  argTypes: {
    isWorking: { control: 'boolean' },
    blurOverlay: { control: 'boolean' },
  },
  args: {
    isOpen: true,
    title: 'Remove member',
    description: 'Dayo will lose access to every project in this organization.',
    confirmText: 'Remove',
    cancelText: 'Keep',
    isWorking: false,
    blurOverlay: false,
    onConfirm: () => {},
    onCancel: () => {},
  },
} satisfies Meta<typeof AkConfirmBox>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The question as it is asked: the way on first, the way out beside it. */
export const Playground: Story = {};

/** Opened from the page, and answered, as a screen drives it. */
export const FromTheScreen: Story = {
  render: function Asked(args) {
    const [isOpen, setIsOpen] = useState(false);
    const [answer, setAnswer] = useState<string>();

    return (
      <div className="flex flex-col items-center gap-4">
        <AkButton color="error" onClick={() => setIsOpen(true)}>
          Remove member
        </AkButton>

        {answer && <AkTypography color="textSecondary">Answered: {answer}</AkTypography>}

        <AkConfirmBox
          {...args}
          isOpen={isOpen}
          onConfirm={() => {
            setAnswer('removed');
            setIsOpen(false);
          }}
          onCancel={() => {
            setAnswer('kept');
            setIsOpen(false);
          }}
        />
      </div>
    );
  },
};

/** While the action runs: the confirming control is busy and the question cannot be dismissed. */
export const Working: Story = {
  args: { isWorking: true },
};

/** A question that needs more than a line, asked in place of the plain one. */
export const WithItsOwnContent: Story = {
  args: {
    description: undefined,
    children: (
      <div className="flex flex-col gap-2.75">
        <AkTypography align="center">This removes 3 projects and 48 scans.</AkTypography>

        <AkTypography align="center" color="textSecondary" variant="body3">
          Reports already downloaded are not affected.
        </AkTypography>
      </div>
    ),
  },
};

/** Asked over a panel that is itself over the page, so what is behind it is blurred as well as dimmed. */
export const OverAPanel: Story = {
  args: { blurOverlay: true },
};
