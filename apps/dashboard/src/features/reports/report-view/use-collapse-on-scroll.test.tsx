import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useCollapseOnScroll } from './use-collapse-on-scroll';

function Page() {
  const [ref, isCollapsed] = useCollapseOnScroll<HTMLElement>();

  return (
    <header ref={ref} data-testid="header" data-collapsed={isCollapsed}>
      Header
    </header>
  );
}

/* jsdom has no ResizeObserver. */
beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {} // NOSONAR
      disconnect() {} // NOSONAR
    }
  );
});

afterEach(() => vi.unstubAllGlobals());

const renderPage = () => {
  const scroller = document.createElement('div');
  const header = document.createElement('div');

  scroller.style.overflowY = 'auto';
  /* jsdom lays nothing out: a page with plenty to scroll, so the header may fold. */
  Object.defineProperty(scroller, 'scrollHeight', { configurable: true, value: 3000 });
  scroller.style.overflowAnchor = 'auto';
  document.body.appendChild(scroller);

  /* The open header's height is read on mount, so it is set on the element React will reuse. */
  Object.defineProperty(HTMLElement.prototype, 'offsetHeight', {
    configurable: true,
    get: () => 160,
  });

  const view = render(<Page />, { container: scroller.appendChild(header) });

  const scrollTo = (top: number) =>
    act(() => {
      scroller.scrollTop = top;
      fireEvent.scroll(scroller);
    });

  return { scroller, scrollTo, view, header: () => screen.getByTestId('header') };
};

describe('useCollapseOnScroll', () => {
  afterEach(() => {
    Reflect.deleteProperty(HTMLElement.prototype, 'offsetHeight');
  });

  it('folds once the page scrolls past the fold point, and opens again only near the top', () => {
    const { scrollTo, header } = renderPage();

    scrollTo(60);
    expect(header()).toHaveAttribute('data-collapsed', 'false');

    scrollTo(70);
    expect(header()).toHaveAttribute('data-collapsed', 'true');

    /* Between the two points it stays as it is, so it does not flicker at either. */
    scrollTo(30);
    expect(header()).toHaveAttribute('data-collapsed', 'true');

    scrollTo(5);
    expect(header()).toHaveAttribute('data-collapsed', 'false');
  });

  it('turns scroll anchoring off on the scroller while mounted, and puts it back after', () => {
    const { scroller, view } = renderPage();

    expect(scroller.style.overflowAnchor).toBe('none');

    view.unmount();

    expect(scroller.style.overflowAnchor).toBe('auto');
  });
});
