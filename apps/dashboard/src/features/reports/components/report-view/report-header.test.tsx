import { faker } from '@faker-js/faker';
import { act, fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { akMT } from '@irene/translations/intl';

import { renderWithRouterContext } from '@tests/render';

import { ReportHeader, type ReportSaveState } from './report-header';

/** Makes every element report this height, which jsdom never lays out. */
const setHeight = (height: number) =>
  Object.defineProperty(HTMLElement.prototype, 'offsetHeight', {
    configurable: true,
    get: () => height,
  });

/** Renders the header at the top of a page with plenty to scroll, as a report is. */
const renderHeader = (saveState?: ReportSaveState) => {
  const name = faker.lorem.words(3);
  const scroller = document.body;

  scroller.style.overflowY = 'auto';
  Object.defineProperty(scroller, 'scrollHeight', { configurable: true, value: 3000 });

  renderWithRouterContext(
    <ReportHeader
      crumb={name}
      title={<h1>{name}</h1>}
      query={faker.lorem.sentence()}
      saveState={saveState}
      actions={<button type="button">{faker.lorem.word()}</button>}
    />
  );

  const scrollTo = (top: number) =>
    act(() => {
      scroller.scrollTop = top;
      fireEvent.scroll(scroller);
    });

  return { name, scrollTo };
};

const breadcrumb = () =>
  screen.getByRole('navigation', { name: akMT('reportModule.view.breadcrumb') });

describe('ReportHeader', () => {
  beforeEach(() => {
    setHeight(160);
  });

  afterEach(() => {
    Reflect.deleteProperty(HTMLElement.prototype, 'offsetHeight');
    Reflect.deleteProperty(document.body, 'scrollHeight');
    document.body.style.overflowY = '';
    document.body.scrollTop = 0;
  });

  it('folds to one line once the page scrolls, keeping whether it is saved beside the title', () => {
    const when = faker.lorem.word();
    const { name, scrollTo } = renderHeader({ kind: 'saved', when });

    expect(breadcrumb().closest('[inert]')).toBeNull();

    scrollTo(200);

    expect(document.querySelector('[data-test-report-header]')).toHaveAttribute(
      'data-collapsed',
      'true'
    );

    expect(breadcrumb().closest('[inert]')).not.toBeNull();

    const titleRow = screen.getByRole('heading', { name }).parentElement;

    expect(titleRow).toHaveTextContent(akMT('reportModule.view.savedWhen', { when }));
  });

  it('folds with nothing beside the title where saved reports are off', () => {
    const { name, scrollTo } = renderHeader();

    scrollTo(200);

    expect(screen.getByRole('heading', { name }).parentElement?.textContent).toBe(name);
    expect(document.querySelector('[data-test-report-save-state]')).toBeNull();
  });
});
