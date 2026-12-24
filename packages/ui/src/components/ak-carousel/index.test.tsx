import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ComponentProps } from 'react';

import {
  AkCarousel,
  AkCarouselContent,
  AkCarouselDots,
  AkCarouselItem,
  AkCarouselNext,
  AkCarouselPrevious,
} from '@irene/ui/ak-carousel';

/** The part of Embla's api the carousel reads and drives. */
interface FakeEmbla {
  on: (event: string, listener: () => void) => void;
  off: (event: string, listener: () => void) => void;
  canScrollPrev: () => boolean;
  canScrollNext: () => boolean;
  selectedScrollSnap: () => number;
  scrollSnapList: () => number[];
  scrollPrev: () => void;
  scrollNext: () => void;
  scrollTo: (index: number) => void;
}

/*
  Embla measures its slides to find where each one snaps, and jsdom lays out
  nothing, so every slide would sit at 0. A fake that snaps one slide at a time
  stands in, created once the viewport mounts as Embla's own hook does.
*/
const embla = vi.hoisted(() => {
  const state: { axes: string[]; created: FakeEmbla[] } = { axes: [], created: [] };

  const create = (slideCount: number): FakeEmbla => {
    const listeners = new Set<() => void>();
    let selected = 0;

    const select = (index: number) => {
      selected = Math.min(Math.max(index, 0), slideCount - 1);
      listeners.forEach((listener) => listener());
    };

    return {
      on: (_event, listener) => listeners.add(listener),
      off: (_event, listener) => listeners.delete(listener),
      canScrollPrev: () => selected > 0,
      canScrollNext: () => selected < slideCount - 1,
      selectedScrollSnap: () => selected,
      scrollSnapList: () => Array.from({ length: slideCount }, (_, index) => index),
      scrollPrev: () => select(selected - 1),
      scrollNext: () => select(selected + 1),
      scrollTo: select,
    };
  };

  return { state, create };
});

vi.mock('embla-carousel-react', async () => {
  const { useCallback, useState } = await import('react');

  const useFakeEmbla = (options?: { axis?: string }) => {
    const [api, setApi] = useState<FakeEmbla>();

    embla.state.axes.push(options?.axis ?? '');

    const ref = useCallback((viewport: HTMLElement | null) => {
      const slideCount = viewport?.firstElementChild?.children.length ?? 0;

      if (slideCount > 0) {
        const created = embla.create(slideCount);

        embla.state.created.push(created);
        setApi(created);
      }
    }, []);

    return [ref, api] as const;
  };

  return { default: useFakeEmbla };
});

const SLIDES = ['Scans by month', 'Findings by severity', 'Apps by platform'];

const renderCarousel = (props: ComponentProps<typeof AkCarousel> = {}) =>
  render(
    <AkCarousel aria-label="Charts" {...props}>
      <AkCarouselContent>
        {SLIDES.map((slide) => (
          <AkCarouselItem key={slide}>{slide}</AkCarouselItem>
        ))}
      </AkCarouselContent>

      <AkCarouselPrevious aria-label="Previous chart" />

      <AkCarouselDots label={(position) => `Chart ${position}`} />

      <AkCarouselNext aria-label="Next chart" />
    </AkCarousel>
  );

const dot = (position: number) => screen.getByRole('button', { name: `Chart ${position}` });
const previous = () => screen.getByRole('button', { name: 'Previous chart' });
const next = () => screen.getByRole('button', { name: 'Next chart' });

/** The row the dots sit in, which takes the press-and-drag. */
const dotRow = () => {
  const row = dot(1).parentElement;

  if (row === null) {
    throw new Error('The dots sit in no row');
  }

  return row;
};

/** Lays the dots out 24px apart from the left edge, which jsdom does not. */
const layOutDots = () => {
  SLIDES.forEach((_, index) => {
    vi.spyOn(dot(index + 1), 'getBoundingClientRect').mockReturnValue(
      new DOMRect(index * 24, 0, 24, 24)
    );
  });
};

/** The x of a dot's centre, once laid out. */
const centreOf = (position: number) => (position - 1) * 24 + 12;

describe('AkCarousel', () => {
  afterEach(() => {
    embla.state.axes = [];
    embla.state.created = [];
    vi.restoreAllMocks();
  });

  it('reads as a carousel region with one slide per item', () => {
    renderCarousel();

    expect(screen.getByRole('region', { name: 'Charts' })).toHaveAttribute(
      'aria-roledescription',
      'carousel'
    );

    expect(screen.getAllByRole('group')).toHaveLength(SLIDES.length);
    expect(screen.getByText(SLIDES[1])).toHaveAttribute('aria-roledescription', 'slide');
  });

  it('draws a dot per slide, marking the first one as in view', () => {
    renderCarousel();

    expect(dot(1)).toHaveAttribute('aria-current', 'true');
    expect(dot(2)).not.toHaveAttribute('aria-current');
    expect(dot(3)).not.toHaveAttribute('aria-current');
  });

  it('can only move forward from the first slide', () => {
    renderCarousel();

    expect(previous()).toBeDisabled();
    expect(next()).toBeEnabled();
  });

  it('moves to the next slide and back with Next and Previous', async () => {
    renderCarousel();

    await userEvent.click(next());

    expect(dot(2)).toHaveAttribute('aria-current', 'true');
    expect(previous()).toBeEnabled();

    await userEvent.click(previous());

    expect(dot(1)).toHaveAttribute('aria-current', 'true');
  });

  it('can only move back from the last slide', async () => {
    renderCarousel();

    await userEvent.click(dot(3));

    expect(dot(3)).toHaveAttribute('aria-current', 'true');
    expect(next()).toBeDisabled();
    expect(previous()).toBeEnabled();
  });

  it('moves between slides with the arrow keys and ignores other keys', async () => {
    renderCarousel();

    dot(1).focus();
    await userEvent.keyboard('{ArrowRight}');

    expect(dot(2)).toHaveAttribute('aria-current', 'true');

    await userEvent.keyboard('{ArrowLeft}');

    expect(dot(1)).toHaveAttribute('aria-current', 'true');

    await userEvent.keyboard('{ArrowDown}');

    expect(dot(1)).toHaveAttribute('aria-current', 'true');
  });

  it('hands its api to the caller once the slides are in place', () => {
    const setApi = vi.fn();

    renderCarousel({ setApi });

    expect(setApi).toHaveBeenCalledWith(embla.state.created[0]);
  });

  it('scrolls sideways unless told to scroll up and down', () => {
    renderCarousel();

    expect(embla.state.axes).toContain('x');
    expect(embla.state.axes).not.toContain('y');
  });

  it('scrolls up and down when vertical, its buttons turned to match', () => {
    renderCarousel({ orientation: 'vertical', opts: { loop: true } });

    expect(embla.state.axes).toContain('y');
    expect(embla.state.axes).not.toContain('x');
    expect(next()).toHaveClass('rotate-90');
    expect(screen.getByText(SLIDES[0])).toHaveClass('pt-4');
  });

  it('offers no way to move and no dots before there are slides', () => {
    const setApi = vi.fn();

    render(
      <AkCarousel aria-label="Charts" setApi={setApi}>
        <AkCarouselPrevious aria-label="Previous chart" />

        <AkCarouselDots label={(position) => `Chart ${position}`} />

        <AkCarouselNext aria-label="Next chart" />
      </AkCarousel>
    );

    expect(previous()).toBeDisabled();
    expect(next()).toBeDisabled();
    expect(screen.queryByRole('button', { name: /^Chart/ })).not.toBeInTheDocument();
    expect(setApi).not.toHaveBeenCalled();
  });

  it('shows the slide under the pointer when the dots are pressed and dragged along', () => {
    renderCarousel();
    layOutDots();

    fireEvent.pointerMove(dotRow(), { pointerId: 1, clientX: centreOf(3) });

    expect(dot(1)).toHaveAttribute('aria-current', 'true');

    fireEvent.pointerDown(dotRow(), { pointerId: 1, clientX: centreOf(2) });

    expect(dot(2)).toHaveAttribute('aria-current', 'true');
    expect(dotRow()).toHaveAttribute('data-held', 'true');

    fireEvent.pointerMove(dotRow(), { pointerId: 1, clientX: centreOf(3) + 5 });

    expect(dot(3)).toHaveAttribute('aria-current', 'true');

    fireEvent.pointerUp(dotRow(), { pointerId: 1 });

    expect(dotRow()).not.toHaveAttribute('data-held');

    fireEvent.pointerMove(dotRow(), { pointerId: 1, clientX: centreOf(1) });

    expect(dot(3)).toHaveAttribute('aria-current', 'true');
  });

  it('lets go of the dots when the pointer is cancelled or its capture lost', () => {
    renderCarousel();

    fireEvent.pointerDown(dotRow(), { pointerId: 1 });
    fireEvent.pointerCancel(dotRow(), { pointerId: 1 });

    expect(dotRow()).not.toHaveAttribute('data-held');

    fireEvent.pointerDown(dotRow(), { pointerId: 1 });
    fireEvent.lostPointerCapture(dotRow(), { pointerId: 1 });

    expect(dotRow()).not.toHaveAttribute('data-held');
  });

  it('refuses a slide placed outside a carousel', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => render(<AkCarouselItem>Lost slide</AkCarouselItem>)).toThrow(
      'useAkCarousel must be used within an <AkCarousel />'
    );
  });
});
