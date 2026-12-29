import type { Meta, StoryObj } from '@storybook/react-vite';
import { AkListbox } from '@irene/ui/ak-listbox';

const meta = {
  title: 'Components/AkListbox',
  component: AkListbox,
  tags: ['autodocs'],
  argTypes: { disabled: { control: 'boolean' } },
  args: { className: 'w-80', placeholder: 'Select a repository', listLabel: 'Repository' },
} satisfies Meta<typeof AkListbox>;

export default meta;

type Story = StoryObj<typeof meta>;

const REPOS = ['appknox/irene', 'appknox/mycroft', 'appknox/moriarty', 'appknox/sherlock'].map(
  (name) => ({ value: name, label: name })
);

export const Default: Story = { args: { options: REPOS } };

export const Chosen: Story = { args: { options: REPOS, value: 'appknox/mycroft' } };

export const Disabled: Story = { args: { options: REPOS, disabled: true } };

/** Several hundred options, which the panel opens on as quickly as it does four. */
export const LongList: Story = {
  args: {
    value: 'appknox/repository-387',
    options: Array.from({ length: 500 }, (_, index) => ({
      value: `appknox/repository-${index}`,
      label: `appknox/repository-${index}`,
    })),
  },
};
