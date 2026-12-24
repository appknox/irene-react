import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import type { ComponentProps } from 'react';

import {
  AkDrawer,
  AkDrawerBody,
  AkDrawerContent,
  AkDrawerFooter,
  AkDrawerHeader,
  AkDrawerTitle,
  AkDrawerTrigger,
} from '@irene/ui/ak-drawer';

const AboutReport = ({
  anchor,
  ...props
}: ComponentProps<typeof AkDrawer> & { anchor?: 'left' | 'right' }) => (
  <AkDrawer {...props}>
    <AkDrawerTrigger>What is this?</AkDrawerTrigger>

    <AkDrawerContent anchor={anchor}>
      <AkDrawerHeader title="About this report" closeLabel="Close" />

      <AkDrawerBody>
        <p>The report lists what the scan found.</p>
      </AkDrawerBody>

      <AkDrawerFooter>
        <button type="button">Download</button>
      </AkDrawerFooter>
    </AkDrawerContent>
  </AkDrawer>
);

const openDrawer = async () => {
  render(<AboutReport />);

  await userEvent.click(screen.getByText('What is this?'));

  return screen.findByRole('dialog', { name: 'About this report' });
};

describe('AkDrawer', () => {
  it('renders nothing until the trigger is used', () => {
    render(<AboutReport />);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('opens from its trigger', async () => {
    expect(await openDrawer()).toBeInTheDocument();
  });

  it('names itself for a screen reader, from the header title', async () => {
    const drawer = await openDrawer();

    expect(drawer).toHaveAccessibleName('About this report');
  });

  it('renders the body and the footer inside it', async () => {
    await openDrawer();

    expect(screen.getByText('The report lists what the scan found.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Download' })).toBeInTheDocument();
  });

  /*
    A toast is raised over whatever is open and often carries the only way to
    act on what just happened, so acting on one must not dismiss what raised it.
  */
  it('stays open when a toast over it is acted on', async () => {
    const user = userEvent.setup();

    await openDrawer();

    const toaster = document.createElement('section');

    toaster.dataset.sonnerToaster = '';
    toaster.innerHTML = '<button type="button">Undo</button>';

    /* The toaster turns pointer events back on for itself, as `AkToaster` does. */
    toaster.style.pointerEvents = 'auto';
    document.body.append(toaster);

    await user.click(screen.getByRole('button', { name: 'Undo' }));

    expect(screen.getByRole('dialog')).toBeInTheDocument();

    toaster.remove();
  });

  it('closes when the page behind it is pressed', async () => {
    await openDrawer();

    /* A press outside is a pointer down followed by the click it becomes. */
    fireEvent.pointerDown(document.body);
    fireEvent.click(document.body);

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('closes from the control in its header', async () => {
    await openDrawer();

    await userEvent.click(screen.getByRole('button', { name: 'Close' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('closes on Escape, the page behind it being reachable again', async () => {
    await openDrawer();

    await userEvent.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('slides in from the right unless another edge is named', async () => {
    const drawer = await openDrawer();

    expect(drawer).toHaveAttribute('data-anchor', 'right');
    expect(drawer).toHaveClass('right-0');
  });

  it('slides in from the edge it is anchored to', async () => {
    render(<AboutReport anchor="left" />);

    await userEvent.click(screen.getByText('What is this?'));

    const drawer = await screen.findByRole('dialog', { name: 'About this report' });

    expect(drawer).toHaveAttribute('data-anchor', 'left');
    expect(drawer).toHaveClass('left-0');
  });

  it('draws its header at the height of a page bar, so the two line up', async () => {
    await openDrawer();

    expect(document.querySelector('[data-slot="drawer-header"]')).toHaveClass('h-14');
  });

  it('stays open while the caller holds it open', async () => {
    render(<AboutReport open />);

    expect(await screen.findByRole('dialog', { name: 'About this report' })).toBeInTheDocument();
  });

  it('draws no backdrop and leaves the page usable when it is not modal', async () => {
    render(
      <div>
        <button type="button">Behind</button>

        <AkDrawer open modal={false}>
          <AkDrawerContent aria-describedby={undefined}>
            <AkDrawerTitle asChild>
              <h2>Customize chart</h2>
            </AkDrawerTitle>
          </AkDrawerContent>
        </AkDrawer>
      </div>
    );

    expect(await screen.findByRole('dialog', { name: 'Customize chart' })).toBeInTheDocument();
    expect(document.querySelector('[data-slot="drawer-overlay"]')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Behind' })).toBeVisible();

    expect(screen.getByRole('heading', { name: 'Customize chart' })).toHaveAttribute(
      'data-slot',
      'drawer-title'
    );
  });
});
