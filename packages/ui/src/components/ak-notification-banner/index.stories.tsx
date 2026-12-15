import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';

import {
  AkNotificationBanner,
  type AkNotificationBannerMessage,
} from '@irene/ui/ak-notification-banner';

import { AkButton } from '@irene/ui/ak-button';
import { AkTypography } from '@irene/ui/ak-typography';

const MESSAGES: AkNotificationBannerMessage[] = [
  {
    id: 'scan-failed',
    icon: 'material-symbols:error',
    color: 'error',
    message: 'The static scan of DVIA 3.1.4 could not be completed.',
  },
  {
    id: 'plan',
    icon: 'material-symbols:warning',
    color: 'warning',
    message: 'Your plan expires in 6 days.',
  },
  {
    id: 'report',
    icon: 'material-symbols:check-circle',
    color: 'success',
    message: 'The report for DVIA 3.1.3 is ready to download.',
  },
];

const meta = {
  title: 'Components/AkNotificationBanner',
  component: AkNotificationBanner,
  tags: ['autodocs'],
  args: { messages: MESSAGES, onClose: () => {} },
} satisfies Meta<typeof AkNotificationBanner>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Several messages in one bar, stepped through in place. */
export const Playground: Story = {
  render: (args) => (
    <div className="w-full">
      <AkNotificationBanner {...args} />
    </div>
  ),
};

/** One message: no pager, since there is nothing to step to. */
export const ASingleMessage: Story = {
  render: (args) => (
    <div className="w-full">
      <AkNotificationBanner {...args} messages={[MESSAGES[0]]} />
    </div>
  ),
};

/** Each colour a message is drawn in, one bar apiece. */
export const Colours: Story = {
  render: (args) => (
    <div className="flex w-full flex-col gap-4">
      {MESSAGES.map((message) => (
        <AkNotificationBanner {...args} key={message.id} messages={[message]} />
      ))}
    </div>
  ),
};

/**
 * Closed by the reader, and emptied by the page: the banner calls `onClose`
 * when nothing is left to render, so the host takes it down either way.
 */
export const ClosedByTheHost: Story = {
  render: function Dismissable(args) {
    const [messages, setMessages] = useState(MESSAGES);
    const [isShown, setIsShown] = useState(true);

    if (!isShown) {
      return (
        <AkButton
          onClick={() => {
            setMessages(MESSAGES);
            setIsShown(true);
          }}
        >
          Show the banner again
        </AkButton>
      );
    }

    return (
      <div className="flex w-full flex-col gap-4">
        <AkNotificationBanner {...args} messages={messages} onClose={() => setIsShown(false)} />

        <div className="flex items-center gap-3.5">
          <AkButton
            variant="outlined"
            disabled={messages.length === 0}
            onClick={() => setMessages((current) => current.slice(1))}
          >
            Resolve the first message
          </AkButton>

          <AkTypography color="textSecondary">{messages.length} left</AkTypography>
        </div>
      </div>
    );
  },
};
