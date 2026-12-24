import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { akMT } from '@irene/translations/intl';

import { renderWithProviders } from '@tests/render';

import { SaveReportDrawer } from './save-report-drawer';

const renderDrawer = () =>
  renderWithProviders(
    <SaveReportDrawer
      open
      onOpenChange={vi.fn()}
      title="Save report"
      defaultName="Open findings by severity"
      submitLabel="Save"
      save={vi.fn()}
      onSaved={vi.fn()}
    />
  );

const nameBox = () => screen.getByRole('textbox', { name: akMT('name') }) as HTMLInputElement;

describe('SaveReportDrawer', () => {
  it('opens with the name focused and all of it selected, so typing replaces it', async () => {
    renderDrawer();

    expect(nameBox()).toHaveFocus();
    expect(nameBox().selectionStart).toBe(0);
    expect(nameBox().selectionEnd).toBe('Open findings by severity'.length);

    await userEvent.keyboard('Weekly');

    expect(nameBox()).toHaveValue('Weekly');
  });

  it('keeps the whole name selected through the click that focuses it, instead of placing the caret mid-text', async () => {
    renderDrawer();

    await userEvent.tab({ shift: true });
    expect(nameBox()).not.toHaveFocus();

    await userEvent.click(nameBox());

    expect(nameBox()).toHaveFocus();
    expect(nameBox().selectionStart).toBe(0);
    expect(nameBox().selectionEnd).toBe('Open findings by severity'.length);

    /* The mouse-up of that click is cancelled, which is what stops the browser collapsing the selection; the next one is left alone. */
    expect(fireEvent.mouseUp(nameBox())).toBe(true);

    nameBox().blur();
    nameBox().focus();

    expect(fireEvent.mouseUp(nameBox())).toBe(false);
  });
});
