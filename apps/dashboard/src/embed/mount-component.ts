import { createElement, Suspense, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';

import { setHostNavigation } from '@irene/ember-bridge/host-navigation';
import { akNotify } from '@irene/ui/notify';

import {
  EMBEDDABLE_PAGES,
  findEmbeddablePage,
  findPageSkeleton,
  type EmbeddablePage,
  type EmbeddablePageName,
} from './pages';

import { PageSkeleton } from './page-skeleton';
import { EmbedProviders } from './providers';
import { ReadySignal } from './ready-signal';
import { applyEmbedConfig, linkStylesheet } from './runtime';
import { ScreenContext } from './screen-context';
import { setHostDrawsTheWait } from './screen-wait';

export interface ComponentMountOptions {
  /* Which page to render. Any string is accepted, since the host names it at runtime. */
  name: EmbeddablePageName | (string & NonNullable<unknown>);

  /** What to render it with. */
  props?: Record<string, unknown>;

  /** Build-time configuration the host resolved. */
  config?: Record<string, string>;

  /** The host's build, so a new one is not served the stylesheet of the last. */
  version?: string;

  /* Called once the page has content. Passing it means this app draws no placeholder. */
  onReady?: () => void;

  /**
   * Called when the page cannot be drawn: its code could not be fetched, or it
   * threw where nothing caught it. React has emptied the element by then, so
   * the host says so in its place.
   */
  onFail?: () => void;

  /**
   * Asks the host to open an address itself.
   *
   * A screen that spans several of the host's own routes calls this when it
   * leaves the one it was mounted on, so the host transitions rather than
   * being left behind on a route the reader is no longer reading — which is
   * what keeps its own navigation, its titles and its breadcrumbs honest.
   */
  onNavigate?: (address: string) => void;
}

export interface MountedComponent {
  /** Renders again with new props, keeping the React tree and its state. */
  update(props?: Record<string, unknown>): void;

  /** Takes the component down. */
  destroy(): void;
}

/**
 * Looks a page up by name, refusing one that is not registered.
 *
 * @param name - The name the host asked for.
 * @returns The page to render.
 */
function resolvePage(name: string): EmbeddablePage {
  const page = findEmbeddablePage(name);

  if (!page) {
    const known = Object.keys(EMBEDDABLE_PAGES);

    throw new Error(
      `No embeddable page named "${name}". ` +
        (known.length > 0 ? `Known pages: ${known.join(', ')}.` : 'None are registered yet.')
    );
  }

  return page;
}

/**
 * Renders one page of this application inside a host's own page.
 *
 * It has no router and no route guards, only the providers it needs: the
 * translations, the query cache and the toaster.
 *
 * @param element - Where it renders. The host must not touch its contents.
 * @param options - Which page, and what to render it with.
 * @returns A handle for updating and taking it down.
 */
export function mountIreneComponent(
  element: HTMLElement,
  options: ComponentMountOptions
): MountedComponent {
  const Page = resolvePage(options.name);
  const ownSkeleton = findPageSkeleton(options.name);

  applyEmbedConfig(options.config);
  linkStylesheet(options.version);
  setHostNavigation(options.onNavigate);

  /* Told here so a screen knows whether a placeholder is already up for it. */
  setHostDrawsTheWait(Boolean(options.onReady));

  element.dataset.reactRoot = '';

  const { onReady, onFail } = options;

  const root: Root = createRoot(element, {
    onUncaughtError: (error) => {
      reportError(error);
      onFail?.();
    },
  });

  /*
    A page with a placeholder of its own draws the whole wait, so Suspense shows it. Otherwise
    `onReady` means the host is keeping its own up, and Suspense is handed nothing to draw.
  */
  let fallback: ReactNode = null;

  if (ownSkeleton) {
    fallback = createElement(ownSkeleton);
  } else if (!onReady) {
    fallback = createElement(PageSkeleton);
  }

  const draw = (props?: Record<string, unknown>) => {
    const page = createElement(Page, props);

    const pageReportingReadiness = onReady ? createElement(ReadySignal, { onReady }, page) : page;

    /*
      The stores are filled inside the boundary, so the wait for them is the same wait as
      the one for the page's own code: the host keeps its placeholder up through both, and
      the screen that follows knows the account and the organization from its first draw.
    */
    const pageWithStoresFilled = createElement(ScreenContext, null, pageReportingReadiness);
    const pageHeldUntilResolved = createElement(Suspense, { fallback }, pageWithStoresFilled);

    root.render(createElement(EmbedProviders, null, pageHeldUntilResolved));
  };

  draw(options.props);

  return {
    update: draw,

    destroy() {
      /* Toasts are held in a module the host keeps loaded, and replayed to the next toaster. */
      akNotify.dismiss();

      /* Unmounting inside the host's own teardown warns, so it waits a tick. */
      setTimeout(() => root.unmount(), 0);
    },
  };
}
