import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { AkIcon } from '@irene/ui/ak-icon';
import { AkTooltip } from '@irene/ui/ak-tooltip';

describe('AkTooltip', () => {
  it('names the trigger once the pointer rests on it', async () => {
    render(
      <AkTooltip title="All projects">
        <button type="button">Open</button>
      </AkTooltip>
    );

    await userEvent.hover(screen.getByRole('button', { name: 'Open' }));

    expect(await screen.findByRole('tooltip')).toHaveTextContent('All projects');
  });

  it('opens from an icon, which is a trigger with no text of its own', async () => {
    render(
      <AkTooltip title="All projects">
        <AkIcon name="material-symbols:info" data-test-icon-trigger />
      </AkTooltip>
    );

    await userEvent.hover(document.querySelector('[data-test-icon-trigger]') as HTMLElement);

    expect(await screen.findByRole('tooltip')).toHaveTextContent('All projects');
  });

  it('says nothing until then, so it does not read as part of the page', () => {
    render(
      <AkTooltip title="All projects">
        <button type="button">Open</button>
      </AkTooltip>
    );

    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('renders the trigger alone when disabled, for a label already on screen', async () => {
    render(
      <AkTooltip title="All projects" disabled>
        <button type="button">Open</button>
      </AkTooltip>
    );

    await userEvent.hover(screen.getByRole('button', { name: 'Open' }));

    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('triggers from a wrapper around a refused control, which hears no pointer itself', () => {
    render(
      <AkTooltip title="A default scenario cannot be removed">
        <button type="button" disabled>
          Delete
        </button>
      </AkTooltip>
    );

    const control = screen.getByRole('button', { name: 'Delete' });

    expect(control).not.toHaveAttribute('data-slot', 'tooltip-trigger');
    expect(control.parentElement).toHaveAttribute('data-slot', 'tooltip-trigger');
  });

  it('triggers from the control itself while it is not refused', () => {
    render(
      <AkTooltip title="Remove this scenario">
        <button type="button">Delete</button>
      </AkTooltip>
    );

    expect(screen.getByRole('button', { name: 'Delete' })).toHaveAttribute(
      'data-slot',
      'tooltip-trigger'
    );
  });

  it('draws a pointer at the trigger when asked', async () => {
    render(
      <AkTooltip title="All projects" arrow>
        <button type="button">Open</button>
      </AkTooltip>
    );

    await userEvent.hover(screen.getByRole('button', { name: 'Open' }));
    await screen.findByRole('tooltip');

    await waitFor(() =>
      expect(document.querySelector('[data-slot="tooltip-arrow"]')).toBeInTheDocument()
    );
  });

  it('fills the pointer to match the surface it points from', async () => {
    render(
      <AkTooltip title="All projects" color="light" arrow>
        <button type="button">Open</button>
      </AkTooltip>
    );

    await userEvent.hover(screen.getByRole('button', { name: 'Open' }));
    await screen.findByRole('tooltip');

    // The pointer is a rotated square, so the surface colour sits on that square.
    await waitFor(() =>
      expect(document.querySelector('[data-slot="tooltip-arrow"] > div')).toHaveClass(
        'bg-background'
      )
    );
  });

  it('draws on the light surface when asked for one', async () => {
    render(
      <AkTooltip title="All projects" color="light">
        <button type="button">Open</button>
      </AkTooltip>
    );

    await userEvent.hover(screen.getByRole('button', { name: 'Open' }));

    expect(await screen.findByRole('tooltip')).toHaveClass('bg-background');
  });
});
