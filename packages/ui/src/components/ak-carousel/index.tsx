import useEmblaCarousel, { type UseEmblaCarouselType } from 'embla-carousel-react';
import * as React from 'react';

import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { cn } from '@irene/ui/cn';

/*
  shadcn's Carousel (new-york-v4) on Embla, with what a slider beside its own
  content needs: the selected slide and the slide count, to say "2 of 3" and draw
  dots, and Previous and Next as plain buttons the caller places, rather than
  pinned outside the frame.
*/

type AkCarouselApi = UseEmblaCarouselType[1];
type UseCarouselParameters = Parameters<typeof useEmblaCarousel>;
type AkCarouselOptions = UseCarouselParameters[0];
type AkCarouselPlugin = UseCarouselParameters[1];

interface AkCarouselProps {
  opts?: AkCarouselOptions;
  plugins?: AkCarouselPlugin;
  orientation?: 'horizontal' | 'vertical';
  setApi?: (api: AkCarouselApi) => void;
}

interface AkCarouselContextProps extends AkCarouselProps {
  carouselRef: UseEmblaCarouselType[0];
  api: AkCarouselApi;
  scrollPrev: () => void;
  scrollNext: () => void;
  scrollTo: (index: number) => void;
  canScrollPrev: boolean;
  canScrollNext: boolean;
  /** The slide in view, from 0. */
  selectedIndex: number;
  /** How many slides there are. */
  slideCount: number;
}

const AkCarouselContext = React.createContext<AkCarouselContextProps | null>(null);

/** The carousel around this component: its position and the ways to move it. */
function useAkCarousel() {
  const context = React.useContext(AkCarouselContext);

  if (!context) {
    throw new Error('useAkCarousel must be used within an <AkCarousel />');
  }

  return context;
}

/** Where an Embla carousel is, kept in state as it moves or its slides change. */
function useCarouselPosition(api: AkCarouselApi) {
  /* Embla is an external store: read it through its events, not copied into state from an effect. */
  const subscribe = React.useCallback(
    (onChange: () => void) => {
      api?.on('select', onChange);
      api?.on('reInit', onChange);

      return () => {
        api?.off('select', onChange);
        api?.off('reInit', onChange);
      };
    },
    [api]
  );

  return {
    canScrollPrev: React.useSyncExternalStore(subscribe, () => api?.canScrollPrev() ?? false),
    canScrollNext: React.useSyncExternalStore(subscribe, () => api?.canScrollNext() ?? false),
    selectedIndex: React.useSyncExternalStore(subscribe, () => api?.selectedScrollSnap() ?? 0),
    slideCount: React.useSyncExternalStore(subscribe, () => api?.scrollSnapList().length ?? 0),
  };
}

/**
 * A row of slides that moves one at a time, by swipe, drag, the arrow keys or
 * the controls placed inside it.
 *
 * @param props.orientation - Whether the slides run across or down.
 * @param props.opts - Embla's options, such as `loop`.
 * @param props.plugins - Embla plugins, such as autoplay.
 * @param props.setApi - Receives Embla's api, for a caller that drives it itself.
 */
function AkCarousel({
  orientation = 'horizontal',
  opts,
  setApi,
  plugins,
  className,
  children,
  ...props
}: React.ComponentProps<'div'> & AkCarouselProps) {
  const [carouselRef, api] = useEmblaCarousel(
    { ...opts, axis: orientation === 'horizontal' ? 'x' : 'y' },
    plugins
  );

  const position = useCarouselPosition(api);

  const scrollPrev = React.useCallback(() => api?.scrollPrev(), [api]);
  const scrollNext = React.useCallback(() => api?.scrollNext(), [api]);
  const scrollTo = React.useCallback((index: number) => api?.scrollTo(index), [api]);

  const handleKeyDown = React.useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        scrollPrev();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        scrollNext();
      }
    },
    [scrollPrev, scrollNext]
  );

  React.useEffect(() => {
    if (api && setApi) {
      setApi(api);
    }
  }, [api, setApi]);

  return (
    <AkCarouselContext.Provider
      value={{ carouselRef, api, opts, orientation, scrollPrev, scrollNext, scrollTo, ...position }}
    >
      <div
        onKeyDownCapture={handleKeyDown}
        className={cn('relative', className)}
        role="region"
        aria-roledescription="carousel"
        data-slot="carousel"
        {...props}
      >
        {children}
      </div>
    </AkCarouselContext.Provider>
  );
}

/** The frame that clips the slides, and the track they move along inside it. */
function AkCarouselContent({ className, ...props }: React.ComponentProps<'div'>) {
  const { carouselRef, orientation } = useAkCarousel();

  return (
    <div ref={carouselRef} className="overflow-hidden" data-slot="carousel-content">
      <div
        className={cn('flex', orientation === 'horizontal' ? '-ml-4' : '-mt-4 flex-col', className)}
        {...props}
      />
    </div>
  );
}

/** One slide, as wide as the frame unless its class says otherwise. */
function AkCarouselItem({ className, ...props }: React.ComponentProps<'div'>) {
  const { orientation } = useAkCarousel();

  return (
    <div
      role="group"
      aria-roledescription="slide"
      data-slot="carousel-item"
      className={cn(
        'min-w-0 shrink-0 grow-0 basis-full',
        orientation === 'horizontal' ? 'pl-4' : 'pt-4',
        className
      )}
      {...props}
    />
  );
}

/** Previous and Next take a label, since the slides are the caller's: "Previous chart", not "Previous slide". */
type AkCarouselButtonProps = Omit<React.ComponentProps<typeof AkIconButton>, 'aria-label'> & {
  'aria-label': string;
};

/** Moves back one slide; disabled at the first slide unless the carousel loops. */
function AkCarouselPrevious({ className, ...props }: AkCarouselButtonProps) {
  const { orientation, scrollPrev, canScrollPrev } = useAkCarousel();

  return (
    <AkIconButton
      variant="outlined"
      size="small"
      data-slot="carousel-previous"
      className={cn('rounded-full', orientation === 'vertical' && 'rotate-90', className)}
      disabled={!canScrollPrev}
      onClick={scrollPrev}
      {...props}
    >
      <AkIcon name="material-symbols:chevron-left" />
    </AkIconButton>
  );
}

/** Moves on one slide; disabled at the last slide unless the carousel loops. */
function AkCarouselNext({ className, ...props }: AkCarouselButtonProps) {
  const { orientation, scrollNext, canScrollNext } = useAkCarousel();

  return (
    <AkIconButton
      variant="outlined"
      size="small"
      data-slot="carousel-next"
      className={cn('rounded-full', orientation === 'vertical' && 'rotate-90', className)}
      disabled={!canScrollNext}
      onClick={scrollNext}
      {...props}
    >
      <AkIcon name="material-symbols:chevron-right" />
    </AkIconButton>
  );
}

/** The dot nearest a pointer's x along the row of dots: the dots differ in width, the one in view being a pill. */
function dotAt(row: HTMLElement, clientX: number) {
  const centres = [...row.children].map((dot) => {
    const { left, width } = dot.getBoundingClientRect();

    return left + width / 2;
  });

  return centres.reduce(
    (nearest, centre, index) =>
      Math.abs(centre - clientX) < Math.abs(centres[nearest] - clientX) ? index : nearest,
    0
  );
}

/**
 * One dot per slide, in neutral greys; the one in view stretches into a pill and
 * slides along as the carousel moves. A dot shows its slide, and each sits in a
 * 24px square it can be clicked anywhere in (corners too; a round button would
 * not take a click there).
 *
 * Pressed and held, as a phone's page dots are, the row sits on a faint tint,
 * and dragging along it moves through the slides under the pointer. Each dot is named by `label`, given its position from 1.
 */
function AkCarouselDots({
  className,
  label,
  ...props
}: React.ComponentProps<'div'> & { label: (position: number) => string }) {
  const { selectedIndex, slideCount, scrollTo } = useAkCarousel();
  const [held, setHeld] = React.useState(false);

  const follow = (event: React.PointerEvent<HTMLDivElement>) =>
    scrollTo(dotAt(event.currentTarget, event.clientX));

  const release = () => setHeld(false);

  return (
    <div
      className={cn('flex items-center justify-center', className)}
      data-slot="carousel-dots"
      {...props}
    >
      <div
        className={cn(
          `
            flex touch-none items-center rounded-full px-1 select-none transition-colors
            duration-150 ease-out
          `,
          /* Held, the row sits on a faint tint, its size unchanged; no shadow. */
          held ? 'bg-black/5' : 'hover:bg-black/3'
        )}
        data-held={held || undefined}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          setHeld(true);
          follow(event);
        }}
        onPointerMove={(event) => held && follow(event)}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
      >
        {Array.from({ length: slideCount }, (_, index) => {
          const current = index === selectedIndex;

          return (
            <button
              key={index}
              type="button"
              aria-label={label(index + 1)}
              aria-current={current || undefined}
              className="
                group flex h-6 min-w-6 cursor-pointer items-center justify-center rounded-sm px-2
                focus-visible:ring-2 focus-visible:ring-neutral-500 focus-visible:outline-none
              "
              onClick={() => scrollTo(index)}
            >
              <span
                aria-hidden
                className={cn(
                  `
                    h-1.5 rounded-full transition-[width,background-color,scale] duration-300
                    ease-out
                  `,
                  /* Only a round dot grows under the pointer; the pill of the slide in view keeps its size. */
                  current
                    ? 'w-5 bg-neutral-700'
                    : `
                      w-1.5 bg-neutral-300
                      group-hover:scale-150 group-hover:bg-neutral-500
                      group-active:scale-175
                    `
                )}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}

export {
  type AkCarouselApi,
  AkCarousel,
  AkCarouselContent,
  AkCarouselItem,
  AkCarouselPrevious,
  AkCarouselNext,
  AkCarouselDots,
};
