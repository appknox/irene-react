import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Fragment, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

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

const open = async (name: string | RegExp) => {
  await userEvent.click(screen.getByRole('button', { name }));
};

describe('AkFilterDropdown', () => {
  it('reads the label and what the caller gives it as the choice', () => {
    render(
      <AkFilterDropdown value="android">
        <AkFilterDropdownTrigger label="Platform" display="Android" />
      </AkFilterDropdown>
    );

    expect(screen.getByRole('button')).toHaveTextContent('Platform -Android');
  });

  it('draws the choice alone when the label is withheld', () => {
    render(
      <AkFilterDropdown value="android">
        <AkFilterDropdownTrigger label="Platform" display="Android" showLabel={false} />
      </AkFilterDropdown>
    );

    expect(screen.getByRole('button')).toHaveTextContent('Android');
    expect(screen.getByText('Platform -')).toHaveClass('sr-only');
  });

  /* A trigger that shows its value alone would otherwise be announced as that value and nothing else. */
  it('is still named by its label for a screen reader', () => {
    render(
      <AkFilterDropdown value="android">
        <AkFilterDropdownTrigger label="Platform" display="Android" showLabel={false} />
      </AkFilterDropdown>
    );

    expect(screen.getByRole('button', { name: /platform/i })).toBeInTheDocument();
  });

  it('opens the panel and marks the chosen item', async () => {
    render(
      <AkFilterDropdown value="ios">
        <AkFilterDropdownTrigger label="Platform" display="iOS" />

        <AkFilterDropdownContent>
          <AkFilterDropdownList label="Platform">
            <AkFilterDropdownItem value="android">Android</AkFilterDropdownItem>

            <AkFilterDropdownItem value="ios">iOS</AkFilterDropdownItem>
          </AkFilterDropdownList>
        </AkFilterDropdownContent>
      </AkFilterDropdown>
    );

    await open(/Platform/);

    expect(screen.getAllByRole('radio')).toHaveLength(2);
    expect(screen.getByRole('radio', { name: 'iOS' })).toBeChecked();
  });

  it('hands back the value chosen and closes', async () => {
    const onValueChange = vi.fn();

    render(
      <AkFilterDropdown value="" onValueChange={onValueChange}>
        <AkFilterDropdownTrigger label="Platform" display="All" />

        <AkFilterDropdownContent>
          <AkFilterDropdownList>
            <AkFilterDropdownItem value="android">Android</AkFilterDropdownItem>
          </AkFilterDropdownList>
        </AkFilterDropdownContent>
      </AkFilterDropdown>
    );

    await open(/Platform/);
    await userEvent.click(screen.getByRole('radio', { name: 'Android' }));

    expect(onValueChange).toHaveBeenCalledWith('android');
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
  });

  it('stays open when the root says choosing does not close it', async () => {
    const onValueChange = vi.fn();

    render(
      <AkFilterDropdown value="" closeOnSelect={false} onValueChange={onValueChange}>
        <AkFilterDropdownTrigger label="Platform" display="All" />

        <AkFilterDropdownContent>
          <AkFilterDropdownList>
            <AkFilterDropdownItem value="android">Android</AkFilterDropdownItem>
          </AkFilterDropdownList>
        </AkFilterDropdownContent>
      </AkFilterDropdown>
    );

    await open(/Platform/);
    await userEvent.click(screen.getByRole('radio', { name: 'Android' }));

    expect(onValueChange).toHaveBeenCalledWith('android');
    expect(screen.getByRole('radio', { name: 'Android' })).toBeInTheDocument();
  });

  it('takes no choice from a disabled item', async () => {
    const onValueChange = vi.fn();

    render(
      <AkFilterDropdown value="" onValueChange={onValueChange}>
        <AkFilterDropdownTrigger label="Platform" display="All" />

        <AkFilterDropdownContent>
          <AkFilterDropdownList>
            <AkFilterDropdownItem value="windows" disabled>
              Windows
            </AkFilterDropdownItem>
          </AkFilterDropdownList>
        </AkFilterDropdownContent>
      </AkFilterDropdown>
    );

    await open(/Platform/);
    await userEvent.click(screen.getByRole('radio', { name: 'Windows' }));

    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('tells the caller when it opens, so the options can be fetched then', async () => {
    const onOpen = vi.fn();

    render(
      <AkFilterDropdown value="" onOpen={onOpen}>
        <AkFilterDropdownTrigger label="Team" display="All" />

        <AkFilterDropdownContent>
          <AkFilterDropdownList emptyMessage="No teams" />
        </AkFilterDropdownContent>
      </AkFilterDropdown>
    );

    expect(onOpen).not.toHaveBeenCalled();

    await open(/Team/);

    expect(onOpen).toHaveBeenCalledOnce();
  });

  it('reports what is typed in the search field', async () => {
    const onSearch = vi.fn();

    render(
      <AkFilterDropdown value="">
        <AkFilterDropdownTrigger label="Team" display="All" />

        <AkFilterDropdownContent>
          <AkFilterDropdownSearch placeholder="Search team" onSearch={onSearch} />

          <AkFilterDropdownList emptyMessage="No teams" />
        </AkFilterDropdownContent>
      </AkFilterDropdown>
    );

    await open(/Team/);
    await userEvent.type(screen.getByRole('textbox', { name: 'Search team' }), 'pay');

    expect(onSearch).toHaveBeenLastCalledWith('pay');
  });

  it('reads back what the caller holds, so a search survives the panel closing', async () => {
    const onSearch = vi.fn();

    render(
      <AkFilterDropdown value="">
        <AkFilterDropdownTrigger label="Team" display="All" />

        <AkFilterDropdownContent>
          <AkFilterDropdownSearch placeholder="Search team" value="pay" onSearch={onSearch} />

          <AkFilterDropdownList emptyMessage="No teams" />
        </AkFilterDropdownContent>
      </AkFilterDropdown>
    );

    await open(/Team/);

    expect(screen.getByRole('textbox', { name: 'Search team' })).toHaveValue('pay');
  });

  it('offers nothing to clear while the field is empty', async () => {
    render(
      <AkFilterDropdown value="">
        <AkFilterDropdownTrigger label="Team" display="All" />

        <AkFilterDropdownContent>
          <AkFilterDropdownSearch placeholder="Search team" onSearch={vi.fn()} />

          <AkFilterDropdownList emptyMessage="No teams" />
        </AkFilterDropdownContent>
      </AkFilterDropdown>
    );

    await open(/Team/);

    expect(screen.queryByRole('button', { name: 'Clear' })).not.toBeInTheDocument();
  });

  it('empties the field and reports it when the search is cleared', async () => {
    const onSearch = vi.fn();

    render(
      <AkFilterDropdown value="">
        <AkFilterDropdownTrigger label="Team" display="All" />

        <AkFilterDropdownContent>
          <AkFilterDropdownSearch placeholder="Search team" onSearch={onSearch} />

          <AkFilterDropdownList emptyMessage="No teams" />
        </AkFilterDropdownContent>
      </AkFilterDropdown>
    );

    await open(/Team/);
    await userEvent.type(screen.getByRole('textbox', { name: 'Search team' }), 'pay');
    await userEvent.click(screen.getByRole('button', { name: 'Clear' }));

    expect(screen.getByRole('textbox', { name: 'Search team' })).toHaveValue('');
    expect(onSearch).toHaveBeenLastCalledWith('');
  });

  it('shows the empty message in place of a list that holds no items', async () => {
    render(
      <AkFilterDropdown value="">
        <AkFilterDropdownTrigger label="Team" display="All" />

        <AkFilterDropdownContent>
          <AkFilterDropdownList emptyMessage="No teams" />
        </AkFilterDropdownContent>
      </AkFilterDropdown>
    );

    await open(/Team/);

    expect(screen.getByText('No teams')).toBeInTheDocument();
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
  });

  it('draws the heading and the footer around the list', async () => {
    render(
      <AkFilterDropdown value="">
        <AkFilterDropdownTrigger label="Platform" display="All" />

        <AkFilterDropdownContent>
          <AkFilterDropdownHeading>Pick one</AkFilterDropdownHeading>

          <AkFilterDropdownList>
            <AkFilterDropdownItem value="android">Android</AkFilterDropdownItem>
          </AkFilterDropdownList>

          <AkFilterDropdownFooter>
            <button type="button">Clear</button>
          </AkFilterDropdownFooter>
        </AkFilterDropdownContent>
      </AkFilterDropdown>
    );

    await open(/Platform/);

    const panel = screen.getByRole('dialog');

    expect(within(panel).getByText('Pick one')).toBeInTheDocument();
    expect(within(panel).getByRole('button', { name: 'Clear' })).toBeInTheDocument();
  });

  it('draws a layout the caller composes in place of a list', async () => {
    render(
      <AkFilterDropdown value="">
        <AkFilterDropdownTrigger label="Date" display="Any" />

        <AkFilterDropdownContent>
          <p>from and to go here</p>
        </AkFilterDropdownContent>
      </AkFilterDropdown>
    );

    await open(/Date/);

    expect(screen.getByText('from and to go here')).toBeInTheDocument();
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
  });

  it('lets a caller hold the open state', async () => {
    const onOpenChange = vi.fn();

    function Holder() {
      const [open, setOpen] = useState(false);

      return (
        <Fragment>
          <button type="button" onClick={() => setOpen(true)}>
            open it
          </button>

          <AkFilterDropdown
            value=""
            open={open}
            onOpenChange={(next) => {
              setOpen(next);
              onOpenChange(next);
            }}
          >
            <AkFilterDropdownTrigger label="Platform" display="All" />

            <AkFilterDropdownContent>
              <AkFilterDropdownList>
                <AkFilterDropdownItem value="android">Android</AkFilterDropdownItem>
              </AkFilterDropdownList>
            </AkFilterDropdownContent>
          </AkFilterDropdown>
        </Fragment>
      );
    }

    render(<Holder />);

    expect(screen.queryByRole('radio')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'open it' }));

    expect(screen.getByRole('radio', { name: 'Android' })).toBeInTheDocument();
  });

  it('refuses to draw a part outside the dropdown', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    expect(() => render(<AkFilterDropdownTrigger label="Platform" />)).toThrow(
      /must be drawn inside an AkFilterDropdown/
    );
  });
});
