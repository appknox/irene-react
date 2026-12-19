import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';

import {
  AkFilterDropdown,
  AkFilterDropdownContent,
  AkFilterDropdownFooter,
  AkFilterDropdownHeading,
  AkFilterDropdownItem,
  AkFilterDropdownList,
  AkFilterDropdownSearch,
  AkFilterDropdownTrigger,
} from '@irene/ui/ak-filter-dropdown';

import { AkButton } from '@irene/ui/ak-button';
import { AkInput } from '@irene/ui/ak-input';
import { AkTypography } from '@irene/ui/ak-typography';
import { StorySection } from '@irene/ui/story-layout';

const PLATFORMS = [
  { label: 'All', value: '' },
  { label: 'Android', value: 'android' },
  { label: 'iOS', value: 'ios' },
  { label: 'Windows', value: 'windows' },
];

const meta = {
  title: 'Components/AkFilterDropdown',
  component: AkFilterDropdown,
  tags: ['autodocs'],
  /* Every story composes its own parts, so the root is given nothing to draw. */
  args: { value: '', children: null },
} satisfies Meta<typeof AkFilterDropdown>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * The parts composed into the ordinary case. A filter that needs no more than
 * this is better written as an `AkFilterSelect`, which composes them for you.
 */
export const Parts: Story = {
  render: function PartsStory() {
    const [platform, setPlatform] = useState('android');
    const chosen = PLATFORMS.find((option) => option.value === platform);

    return (
      <StorySection title="Parts">
        <AkFilterDropdown value={platform} onValueChange={setPlatform}>
          <AkFilterDropdownTrigger label="Platform" display={chosen?.label} />

          <AkFilterDropdownContent>
            <AkFilterDropdownHeading>Platform</AkFilterDropdownHeading>

            <AkFilterDropdownList label="Platform">
              {PLATFORMS.map((option) => (
                <AkFilterDropdownItem key={option.value} value={option.value}>
                  {option.label}
                </AkFilterDropdownItem>
              ))}
            </AkFilterDropdownList>
          </AkFilterDropdownContent>
        </AkFilterDropdown>
      </StorySection>
    );
  },
};

/** A long list gets a search field above it, as the team filter has. */
export const Searchable: Story = {
  render: function SearchableStory() {
    const teams = [
      { label: 'All', value: '' },
      { label: 'Payments', value: '1' },
      { label: 'Identity', value: '2' },
    ];

    const [team, setTeam] = useState('');
    const [query, setQuery] = useState('');

    const matching = teams.filter((option) =>
      option.label.toLowerCase().includes(query.toLowerCase())
    );

    return (
      <StorySection title="Searchable">
        <AkFilterDropdown value={team} onValueChange={setTeam}>
          <AkFilterDropdownTrigger
            label="Team"
            display={teams.find((option) => option.value === team)?.label ?? 'All'}
          />

          <AkFilterDropdownContent>
            <AkFilterDropdownHeading>Team</AkFilterDropdownHeading>

            <AkFilterDropdownSearch placeholder="Search team by name" onSearch={setQuery} />

            <AkFilterDropdownList label="Team" emptyMessage="No results found">
              {matching.map((option) => (
                <AkFilterDropdownItem key={option.value} value={option.value}>
                  {option.label}
                </AkFilterDropdownItem>
              ))}
            </AkFilterDropdownList>
          </AkFilterDropdownContent>
        </AkFilterDropdown>
      </StorySection>
    );
  },
};

/** The panel holds whatever the filter needs, which is why the parts exist. */
export const CustomLayout: Story = {
  render: () => (
    <StorySection title="Custom layout">
      <AkFilterDropdown value="">
        <AkFilterDropdownTrigger label="Date" display="Any" />

        <AkFilterDropdownContent>
          <AkFilterDropdownHeading>Date</AkFilterDropdownHeading>

          <div className="flex w-64 flex-col gap-2 p-3.5">
            <AkTypography variant="body2">From</AkTypography>

            <AkInput type="date" />

            <AkTypography variant="body2">To</AkTypography>

            <AkInput type="date" />
          </div>

          <AkFilterDropdownFooter>
            <AkButton size="sm">Apply</AkButton>
          </AkFilterDropdownFooter>
        </AkFilterDropdownContent>
      </AkFilterDropdown>
    </StorySection>
  ),
};

/** An item that is offered but cannot be chosen. */
export const DisabledItem: Story = {
  render: () => (
    <StorySection title="Disabled item">
      <AkFilterDropdown value="android">
        <AkFilterDropdownTrigger label="Platform" display="Android" />

        <AkFilterDropdownContent>
          <AkFilterDropdownList label="Platform">
            <AkFilterDropdownItem value="android">Android</AkFilterDropdownItem>

            <AkFilterDropdownItem value="windows" disabled>
              Windows
            </AkFilterDropdownItem>
          </AkFilterDropdownList>
        </AkFilterDropdownContent>
      </AkFilterDropdown>
    </StorySection>
  ),
};
