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

/* jsdom lays nothing out, so the sizes the hook reads are set by hand. */
const sized = (element: HTMLElement, sizes: Record<string, number>) => {
  for (const [key, value] of Object.entries(sizes)) {
    Object.defineProperty(element, key, { configurable: true, value });
  }
};

/* The header's resizes, reported by hand since jsdom never resizes anything. */
let reportResize = () => {};

beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: () => void) {
        reportResize = callback;
      }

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
  scroller.style.overflowAnchor = 'auto';
  document.body.appendChild(scroller);

  /* The open header's height is read on mount, so it is set on the element React will reuse. */
  Object.defineProperty(HTMLElement.prototype, 'offsetHeight', { configurable: true, get: () => 160 });

  const view = render(<Page />, { container: scroller.appendChild(header) });

  const scrollTo = (top: number) =>
    act(() => {
      scroller.scrollTop = top;
      fireEvent.scroll(scroller);
    });

  const resizeHeader = (height: number) =>
    act(() => {
      sized(screen.getByTestId('header'), { offsetHeight: height });
      reportResize();
    });

  return { scroller, scrollTo, resizeHeader, view, header: () => screen.getByTestId('header') };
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

  it('adds the space the folded header gave up under the page, and takes it away when it opens', () => {
    const { scroller, scrollTo, resizeHeader } = renderPage();

    scrollTo(70);
    resizeHeader(60);

    expect(scroller.style.paddingBottom).toContain('+ 100px');

    scrollTo(0);

    expect(scroller.style.paddingBottom).toBe('');
  });

  it('turns scroll anchoring off on the scroller while mounted, and puts it back after', () => {
    const { scroller, view } = renderPage();

    expect(scroller.style.overflowAnchor).toBe('none');

    view.unmount();

    expect(scroller.style.overflowAnchor).toBe('auto');
  });
});
