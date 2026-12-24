import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { akMT } from '@irene/translations/intl';

import { FEATURED_TEMPLATES } from '@/features/reports/pages/templates/templates';
import { renderWithRouterContext } from '@tests/render';

import { TemplateChips } from './template-chips';

const [first, second] = FEATURED_TEMPLATES;

const chip = (template: (typeof FEATURED_TEMPLATES)[number]) =>
  screen.getByRole('button', { name: akMT(template.name) });

describe('TemplateChips', () => {
  afterEach(() => vi.restoreAllMocks());

  it('fades the other templates, then asks the picked one, and takes no second pick meanwhile', async () => {
    const onSend = vi.fn();

    renderWithRouterContext(<TemplateChips onSend={onSend} />);

    await userEvent.click(chip(first));
    await userEvent.click(chip(second));

    expect(chip(second)).toHaveStyle({ opacity: '0' });
    expect(chip(first)).toHaveStyle({ opacity: '1' });

    await waitFor(() => expect(onSend).toHaveBeenCalledWith(first.prompt));
    expect(onSend).toHaveBeenCalledTimes(1);
  });

  it('asks the picked template at once under reduced motion', async () => {
    const matchMedia = window.matchMedia.bind(window);
    const onSend = vi.fn();

    vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({
      ...matchMedia(query),
      matches: query.includes('prefers-reduced-motion'),
    }));

    renderWithRouterContext(<TemplateChips onSend={onSend} />);

    await userEvent.click(chip(first));

    expect(onSend).toHaveBeenCalledWith(first.prompt);
    expect(chip(second)).toHaveStyle({ opacity: '1' });
  });
});
