import type { Meta, StoryObj } from '@storybook/react-vite';
import { AkTextarea } from '@irene/ui/ak-textarea';

const meta = {
  title: 'Components/AkTextarea',
  component: AkTextarea,
  tags: ['autodocs'],
  argTypes: {
    rows: { control: 'number' },
    disabled: { control: 'boolean' },
    errorMessage: { control: 'text' },
    variant: { control: 'inline-radio', options: ['outlined', 'plain'] },
    autosize: { control: 'boolean' },
  },
  args: { rows: 6, disabled: false, placeholder: 'What this is for' },
} satisfies Meta<typeof AkTextarea>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithError: Story = { args: { errorMessage: 'Please enter all the details' } };

/** No box of its own, for a field inside a frame the screen draws, such as a message composer. */
export const Plain: Story = { args: { variant: 'plain', rows: 1, autosize: true } };

/** Grows with what is typed instead of being dragged taller. */
export const Autosize: Story = { args: { autosize: true, rows: 1 } };
