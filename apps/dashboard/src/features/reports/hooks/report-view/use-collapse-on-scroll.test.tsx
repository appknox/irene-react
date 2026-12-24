import { act, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useCollapseOnScroll } from './use-collapse-on-scroll';

function Page() {
  const [ref, isCollapsed] = useCollapseOnScroll<HTMLElement>();

  return (
    <header ref={ref} data-test-collapsing-header data-collapsed={isCollapsed}>
      Header
    </header>
  );
}

/** The header's resize callback, so a test can play a height change. */
let resized: () => void = () => undefined;

/* jsdom has no ResizeObserver. */
beforeEach(() => {
  resized = () => undefined;

  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: () => void) {
        resized = callback;
      }

      observe() {} // NOSONAR
      disconnect() {} // NOSONAR
    }
  );
});

/** A page whose header never reaches the hook, as before it mounts. */
function Unattached() {
  const [, isCollapsed] = useCollapseOnScroll<HTMLElement>();

  return <p data-test-unattached-header data-collapsed={isCollapsed} />;
}

/** The element carrying a data-test attribute, failing the test when it is missing. */
const _byTestAttribute = (attribute: string) => {
  const element = document.querySelector<HTMLElement>(`[${attribute}]`);

  if (!element) {
    throw new Error(`Nothing carries ${attribute}`);
  }

  return element;
};

/** Makes every element report this height. */
const setHeight = (height: number) =>
  Object.defineProperty(HTMLElement.prototype, 'offsetHeight', {
    configurable: true,
    get: () => height,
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
  setHeight(160);

  const view = render(<Page />, { container: scroller.appendChild(header) });

  const scrollTo = (top: number) =>
    act(() => {
      scroller.scrollTop = top;
      fireEvent.scroll(scroller);
    });

  return {
    scroller,
    scrollTo,
    view,
    header: () => _byTestAttribute('data-test-collapsing-header'),
  };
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

  it('keeps the open header’s place as a margin while it folds, and gives it back once open', () => {
    vi.useFakeTimers();

    const { scrollTo, header } = renderPage();

    scrollTo(100);
    setHeight(60);
    act(() => resized());

    expect(header()).toHaveStyle({ marginBottom: '100px' });

    scrollTo(0);
    setHeight(160);
    act(() => resized());

    expect(header()).toHaveStyle({ marginBottom: '' });

    /* Until the fold has settled, the place it had is still kept. */
    setHeight(150);
    act(() => resized());

    expect(header()).toHaveStyle({ marginBottom: '10px' });

    act(() => vi.advanceTimersByTime(400));

    expect(header()).toHaveStyle({ marginBottom: '' });

    vi.useRealTimers();
  });

  it('stays open when the header is not in the page', () => {
    render(<Unattached />);

    expect(_byTestAttribute('data-test-unattached-header')).toHaveAttribute(
      'data-collapsed',
      'false'
    );
  });
});
