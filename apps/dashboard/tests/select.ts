import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

/**
 * Picks an option of a design system select: opens it and clicks the option.
 *
 * @param trigger - The select's trigger.
 * @param name - The option's label.
 */
export async function chooseOption(trigger: HTMLElement, name: string | RegExp) {
  await userEvent.click(trigger);
  await userEvent.click(await screen.findByRole('option', { name }));
}

/**
 * Reads the labels a design system select offers, then closes it again.
 *
 * @param trigger - The select's trigger.
 * @returns The option labels, in order.
 */
export async function optionLabels(trigger: HTMLElement) {
  await userEvent.click(trigger);

  const labels = within(await screen.findByRole('listbox'))
    .getAllByRole('option')
    .map((option) => option.textContent);

  await userEvent.keyboard('{Escape}');

  return labels;
}
