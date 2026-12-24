import type { Meta, StoryObj } from '@storybook/react-vite';

import {
  AkConversation,
  AkConversationContent,
  AkConversationEmptyState,
  AkConversationScrollButton,
} from '@irene/ui/ak-conversation';

import { AkIcon } from '@irene/ui/ak-icon';

/** Alternating messages, enough to scroll, so the log has something to follow. */
const MESSAGES = Array.from({ length: 12 }, (_, index) => ({
  id: index,
  mine: index % 2 === 0,
  text:
    index % 2 === 0
      ? `Question ${index / 2 + 1}: which apps have open critical findings?`
      : 'Three apps do: two Android builds and one iOS build, all from the last scan.',
}));

const meta = {
  title: 'Components/AkConversation',
  component: AkConversation,
  tags: ['autodocs'],
  parameters: { layout: 'padded' },
  /* Each story draws its own messages. */
  args: { children: null },
} satisfies Meta<typeof AkConversation>;

export default meta;

type Story = StoryObj<typeof meta>;

/** A log longer than its frame: it opens at the newest message, and the button returns there once scrolled up. */
export const Default: Story = {
  render: (args) => (
    <div className="flex h-96 flex-col rounded-md border border-border">
      <AkConversation {...args}>
        <AkConversationContent>
          {MESSAGES.map((message) => (
            <p
              key={message.id}
              className={
                message.mine
                  ? 'm-0 max-w-[70%] self-end rounded-2xl bg-neutral-100 px-4 py-2.5 text-base'
                  : 'm-0 max-w-[70%] text-base'
              }
            >
              {message.text}
            </p>
          ))}
        </AkConversationContent>

        <AkConversationScrollButton aria-label="Scroll to the latest message" />
      </AkConversation>
    </div>
  ),
};

/** No messages yet: the title, description and icon stand in for them. */
export const Empty: Story = {
  render: (args) => (
    <div className="flex h-72 flex-col rounded-md border border-border">
      <AkConversation {...args}>
        <AkConversationContent className="h-full">
          <AkConversationEmptyState
            icon={<AkIcon name="material-symbols:chat-bubble" className="size-8" />}
            title="No messages yet"
            description="Ask a question to start the conversation."
          />
        </AkConversationContent>
      </AkConversation>
    </div>
  ),
};
