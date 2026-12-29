import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { AkDrawer, AkDrawerContent, AkDrawerHeader } from '@irene/ui/ak-drawer';
import { AkListbox } from '@irene/ui/ak-listbox';

const REPOS = [
  { value: 'appknox/irene', label: 'appknox/irene' },
  { value: 'appknox/mycroft', label: 'appknox/mycroft' },
  { value: 'appknox/moriarty', label: 'appknox/moriarty' },
];

const Repos = (props: Partial<React.ComponentProps<typeof AkListbox>>) => (
  <AkListbox
    options={REPOS}
    placeholder="Select a repository"
    listLabel="Repository"
    aria-label="Repository"
    {...props}
  />
);

describe('what the trigger reads', () => {
  it('reads the placeholder while nothing is chosen', () => {
    render(<Repos />);

    expect(screen.getByRole('combobox')).toHaveTextContent('Select a repository');
  });

  it('reads the chosen option', () => {
    render(<Repos value="appknox/mycroft" />);

    expect(screen.getByRole('combobox')).toHaveTextContent('appknox/mycroft');
  });

  it('reads the chosen option that the list has yet to be opened on', () => {
    render(<Repos value="appknox/moriarty" />);

    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(screen.getByRole('combobox')).toHaveTextContent('appknox/moriarty');
  });

  it('takes no choice while it is disabled', async () => {
    const user = userEvent.setup();

    render(<Repos disabled />);

    await user.click(screen.getByRole('combobox'));

    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });
});

describe('choosing from the list', () => {
  it('draws every option', async () => {
    const user = userEvent.setup();

    render(<Repos />);

    await user.click(screen.getByRole('combobox'));

    expect(await screen.findAllByRole('option')).toHaveLength(REPOS.length);
  });

  it('marks the chosen option', async () => {
    const user = userEvent.setup();

    render(<Repos value="appknox/mycroft" />);

    await user.click(screen.getByRole('combobox'));

    expect(await screen.findByRole('option', { name: 'appknox/mycroft' })).toHaveAttribute(
      'aria-selected',
      'true'
    );
  });

  it('hands back the option clicked and closes', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();

    render(<Repos onValueChange={onValueChange} />);

    await user.click(screen.getByRole('combobox'));
    await user.click(await screen.findByRole('option', { name: 'appknox/moriarty' }));

    expect(onValueChange).toHaveBeenCalledWith('appknox/moriarty');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('takes no choice from a click beside the rows', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();

    render(<Repos onValueChange={onValueChange} />);

    await user.click(screen.getByRole('combobox'));
    await user.click(await screen.findByRole('listbox'));

    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('follows the pointer', async () => {
    const user = userEvent.setup();

    render(<Repos />);

    await user.click(screen.getByRole('combobox'));
    await user.hover(await screen.findByRole('option', { name: 'appknox/mycroft' }));

    expect(screen.getByRole('listbox')).toHaveAttribute(
      'aria-activedescendant',
      screen.getByRole('option', { name: 'appknox/mycroft' }).id
    );
  });
});

describe('the keys the list takes', () => {
  it('opens on the chosen option', async () => {
    const user = userEvent.setup();

    render(<Repos value="appknox/moriarty" />);

    await user.click(screen.getByRole('combobox'));

    expect(await screen.findByRole('listbox')).toHaveAttribute(
      'aria-activedescendant',
      screen.getByRole('option', { name: 'appknox/moriarty' }).id
    );
  });

  it.each([
    {
      behaviour: 'moves between the rows',
      keys: '{ArrowDown}{ArrowDown}{ArrowUp}{Enter}',
      chosen: 'appknox/mycroft',
    },
    {
      behaviour: 'stops at the ends of the list',
      keys: '{ArrowUp}{ArrowUp}{End}{ArrowDown}{Enter}',
      chosen: 'appknox/moriarty',
    },
    {
      behaviour: 'goes to the first row and the last',
      keys: '{End}{Home} ',
      chosen: 'appknox/irene',
    },
    {
      behaviour: 'jumps to the option the typed letters name',
      keys: 'appknox/mo{Enter}',
      chosen: 'appknox/moriarty',
    },
    {
      behaviour: 'stays where it is where the letters name nothing',
      keys: 'zz{Enter}',
      chosen: 'appknox/irene',
    },
  ])('$behaviour', async ({ keys, chosen }) => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();

    render(<Repos onValueChange={onValueChange} />);

    await user.click(screen.getByRole('combobox'));
    await screen.findByRole('listbox');

    await user.keyboard(keys);

    expect(onValueChange).toHaveBeenCalledWith(chosen);
  });

  it('walks through the options one letter names', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();

    render(<Repos onValueChange={onValueChange} />);

    await user.click(screen.getByRole('combobox'));
    await screen.findByRole('listbox');

    await user.keyboard('a');
    await new Promise((resolve) => setTimeout(resolve, 600));
    await user.keyboard('a{Enter}');

    expect(onValueChange).toHaveBeenCalledWith('appknox/moriarty');
  });

  it('closes on Escape without a choice', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();

    render(<Repos onValueChange={onValueChange} />);

    await user.click(screen.getByRole('combobox'));
    await screen.findByRole('listbox');

    await user.keyboard('{Escape}');

    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('holds no list where it has no options', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();

    render(<Repos options={[]} onValueChange={onValueChange} />);

    await user.click(screen.getByRole('combobox'));
    await screen.findByRole('listbox');

    await user.keyboard('a{ArrowDown}{Enter}');

    expect(screen.queryAllByRole('option')).toHaveLength(0);
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

describe('inside a drawer', () => {
  const Drawered = (props: Partial<React.ComponentProps<typeof AkListbox>>) => (
    <AkDrawer open>
      <AkDrawerContent>
        <AkDrawerHeader title="GitHub Integration" closeLabel="Close" />

        <Repos {...props} />
      </AkDrawerContent>
    </AkDrawer>
  );

  it('opens the list over the drawer', async () => {
    const user = userEvent.setup();

    render(<Drawered />);

    await user.click(screen.getByRole('combobox'));

    expect(await screen.findAllByRole('option')).toHaveLength(REPOS.length);
  });

  it('hands back the option clicked', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();

    render(<Drawered onValueChange={onValueChange} />);

    await user.click(screen.getByRole('combobox'));
    await user.click(await screen.findByRole('option', { name: 'appknox/mycroft' }));

    expect(onValueChange).toHaveBeenCalledWith('appknox/mycroft');
  });
});

describe('what the embed needs from it', () => {
  it('keeps the popover slot, which the host layers the panel by', async () => {
    const user = userEvent.setup();

    render(<Repos />);

    await user.click(screen.getByRole('combobox'));

    const list = await screen.findByRole('listbox');

    expect(list.closest('[data-slot="popover-content"]')).not.toBeNull();
  });
});

describe('a name too long for the row', () => {
  const LONG = 'appknox/a-repository-with-a-name-far-wider-than-the-panel-it-is-drawn-in';

  /** jsdom lays nothing out, so a row reports the width it would have in a browser. */
  const drawRowAt = (width: number) => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(width);
    vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(LONG.length * 8);
  };

  it('reads in full from a tooltip on the row', async () => {
    const user = userEvent.setup();

    drawRowAt(120);

    render(<Repos options={[{ value: LONG, label: LONG }]} />);

    await user.click(screen.getByRole('combobox'));
    await user.hover(await screen.findByText(LONG));

    expect(await screen.findByRole('tooltip')).toHaveTextContent(LONG);
  });

  it('raises no tooltip for a name the row draws in full', async () => {
    const user = userEvent.setup();

    drawRowAt(LONG.length * 8);

    render(<Repos options={[{ value: LONG, label: LONG }]} />);

    await user.click(screen.getByRole('combobox'));
    await user.hover(await screen.findByText(LONG));

    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('is cut on the trigger, which carries no tooltip', async () => {
    const user = userEvent.setup();

    render(<Repos options={[{ value: LONG, label: LONG }]} value={LONG} />);

    const trigger = screen.getByRole('combobox');

    await user.hover(trigger);

    expect(trigger.querySelector('[data-slot="listbox-value"]')).toHaveClass('truncate');
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });
});
