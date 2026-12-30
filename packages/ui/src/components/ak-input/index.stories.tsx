import type { Meta, StoryObj } from '@storybook/react-vite';

import { AkIcon } from '@irene/ui/ak-icon';
import { AkInput } from '@irene/ui/ak-input';
import { AkLabel } from '@irene/ui/ak-label';

const meta = {
  title: 'Components/AkInput',
  component: AkInput,
  tags: ['autodocs'],
  argTypes: {
    type: {
      control: 'select',
      options: [
        'text',
        'email',
        'password',
        'search',
        'number',
        'tel',
        'url',
        'date',
        'time',
        'datetime-local',
        'month',
        'week',
        'color',
        'file',
      ],
    },
    disabled: { control: 'boolean' },
  },
  args: { placeholder: 'ApiProject name' },
} satisfies Meta<typeof AkInput>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Every state side by side, to catch one drifting from the others. */
export const AllStates: Story = {
  render: () => (
    <div className="flex w-64 flex-col gap-3">
      <AkInput placeholder="Default" />

      <AkInput placeholder="With a value" defaultValue="irene" />

      <AkInput placeholder="Disabled" disabled />

      <AkInput placeholder="Invalid" aria-invalid />

      <AkInput type="password" defaultValue="secret" />
    </div>
  ),
};

/** The pairing every form uses: a label that focuses its control. */
export const WithLabel: Story = {
  render: () => (
    <div className="flex w-64 flex-col gap-2">
      <AkLabel htmlFor="project">ApiProject name</AkLabel>

      <AkInput id="project" placeholder="Acme Mobile" />
    </div>
  ),
};

/** The input types the app uses, to check padding and the native controls each one adds. */
export const AllTypes: Story = {
  render: () => (
    <div className="flex w-72 flex-col gap-3">
      <AkInput type="text" placeholder="Text" />

      <AkInput type="email" placeholder="you@appknox.com" />

      <AkInput type="password" defaultValue="secret" />

      <AkInput type="search" placeholder="Search projects" />

      <AkInput type="number" placeholder="42" />

      <AkInput type="tel" placeholder="+1 555 0100" />

      <AkInput type="url" placeholder="https://appknox.com" />

      <AkInput type="date" />

      <AkInput type="time" />

      <AkInput type="datetime-local" />

      <AkInput type="month" />

      <AkInput type="week" />

      <AkInput type="color" defaultValue="#ff4d3f" />

      <AkInput type="file" />
    </div>
  ),
};

/** The error states: a coloured border alone, and a border with its message. */
export const Errors: Story = {
  render: () => (
    <div className="flex w-72 flex-col gap-4">
      <AkInput hasError defaultValue="wrong@appknox" />

      <AkInput errorMessage="Account Locked Out" defaultValue="wrong@appknox" />
    </div>
  ),
};

export const Default: Story = {};

/** An icon inside the leading edge, as a search field has. */
export const WithLeftAdornment: Story = {
  args: {
    type: 'search',
    placeholder: 'Search projects',
    leftAdornment: <AkIcon name="material-symbols:search" className="size-4.5" />,
    className: 'pl-1.75',
  },
};

export const Disabled: Story = { args: { disabled: true } };

export const Invalid: Story = { args: { 'aria-invalid': true } };

export const Password: Story = { args: { type: 'password', defaultValue: 'secret' } };
