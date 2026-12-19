import Route from '@ember/routing/route';
import { service } from '@ember/service';
import { all } from 'rsvp';
import type RouterService from '@ember/routing/router-service';
import type RouteInfo from '@ember/routing/route-info';
import type Transition from '@ember/routing/transition';
import type IntlService from 'ember-intl/services/intl';

import {
  loadMigratedRoutes,
  startReactHandover,
} from 'irene/utils/react-handover';

import type { SessionService } from 'irene/adapters/auth-base';
import type ConfigurationService from 'irene/services/configuration';
import type WhitelabelService from 'irene/services/whitelabel';
import type AnalyticsService from 'irene/services/analytics';
import type LoggerService from 'irene/services/logger';
import { adoptReactSession } from 'irene/utils/react-session';

interface HeadDataService {
  title: string;
  favicon: string;
}

export default class ApplicationRoute extends Route {
  @service declare headData: HeadDataService;
  @service declare intl: IntlService;
  @service declare whitelabel: WhitelabelService;
  @service declare configuration: ConfigurationService;
  @service declare analytics: AnalyticsService;
  @service declare session: SessionService;
  @service declare logger: LoggerService;
  @service declare router: RouterService;
  @service('browser/window') declare window: Window;

  async beforeModel(): Promise<void> {
    /* A migrated sign-in page authenticates on the React side, writing only its own entry. */
    adoptReactSession();

    /* Read before the first transition is judged, or a migrated page is missed. */
    await loadMigratedRoutes();

    this.#handOverMigratedPages();

    try {
      await this.session.setup();
    } catch (error) {
      this.logger.error('Failed to setup session', error);
    }

    // Fetch server and frontend configuration
    await all([
      this.configuration.serverConfigFetch(),
      this.configuration.getFrontendConfig(),
    ]);

    this.initializePosthogAfterFirstRender();

    return this.intl.setLocale(['en']);
  }

  /**
   * The URL a transition is headed for.
   *
   * Built from the destination's own dynamic segments and those of the routes
   * above it, in that order, which is what `urlFor` takes.
   *
   * @param destination - Where the transition is going.
   * @returns The URL, or nothing where it cannot be worked out.
   */
  #urlFor(destination: RouteInfo | null): string | undefined {
    if (!destination) {
      return undefined;
    }

    const chain: RouteInfo[] = [];

    for (
      let route: RouteInfo | null = destination;
      route;
      route = route.parent
    ) {
      chain.unshift(route);
    }

    const segments = chain.flatMap((route) =>
      Object.values(route.params ?? {})
    );

    try {
      return this.router.urlFor(
        destination.name,
        ...segments.filter(
          (segment): segment is string => typeof segment === 'string'
        )
      );
    } catch (error) {
      this.logger.error(
        'Failed to work out where a transition was headed',
        error
      );

      return undefined;
    }
  }

  /**
   * Loads the React app for a page it has taken over.
   *
   * The server picks the app for a URL, but only when the browser asks it for a
   * document. An in-app transition never does, so one headed for a migrated
   * page is turned into a page load.
   */
  #handOverMigratedPages(): void {
    this.router.on('routeWillChange', (transition: Transition) => {
      const url = this.#urlFor(transition.to);

      if (!url) {
        return;
      }

      const handover = startReactHandover(url);

      if (handover) {
        transition.abort();
        this.window.location.assign(handover);
      }
    });
  }

  /**
   * Starts PostHog once the first page has rendered and the browser is idle,
   * so its start-up work does not delay the first paint.
   */
  initializePosthogAfterFirstRender() {
    const initialize = () => {
      // Tests tear the app down before the idle callback can run.
      if (this.isDestroying || this.isDestroyed) {
        return;
      }

      try {
        this.analytics.initializePosthog();
      } catch (error) {
        this.logger.error('Failed to initialize PostHog', error);
      }
    };

    // The first route has rendered by the time routeDidChange fires; the idle
    // callback then runs after the browser paints it.
    const initializeWhenIdle = () => {
      this.router.off('routeDidChange', initializeWhenIdle);

      if (typeof this.window.requestIdleCallback === 'function') {
        this.window.requestIdleCallback(initialize, { timeout: 3000 });
      } else {
        setTimeout(initialize, 0);
      }
    };

    this.router.on('routeDidChange', initializeWhenIdle);
  }

  afterModel(): void {
    this.headData.title = this.whitelabel.name;
    this.headData.favicon = this.whitelabel.favicon;
  }

  model() {
    return {
      body_classes: `theme-${this.whitelabel.theme}`,
    };
  }
}
