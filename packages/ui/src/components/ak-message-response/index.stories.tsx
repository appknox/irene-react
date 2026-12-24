import type { Meta, StoryObj } from '@storybook/react-vite';
import { AkMessageResponse } from '@irene/ui/ak-message-response';

const ANSWER = `Here are the open findings by severity for your **10 apps**, from the latest build of each.

- **3** apps have critical findings
- The most common finding is \`android:debuggable\`

| App | Critical | High |
| --- | --- | --- |
| com.demo.banking | 2 | 2 |
| com.demo.pay.ios | 3 | 6 |`;

const meta = {
  title: 'Components/AkMessageResponse',
  component: AkMessageResponse,
  tags: ['autodocs'],
  argTypes: { children: { control: 'text' } },
  args: { children: ANSWER },
} satisfies Meta<typeof AkMessageResponse>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Paragraphs, emphasis, a list, inline code and a small table, in the design system's type. */
export const Default: Story = {};

/** A heading, a link and raw HTML are not drawn: only their text is kept. */
export const DisallowedMarkup: Story = {
  args: {
    children:
      '# A heading\n\nA [link](https://example.com) and <b>raw HTML</b> show as plain text.',
  },
};
