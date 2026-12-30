import { isDestroyed, registerDestructor } from '@ember/destroyable';
import { service } from '@ember/service';
import Modifier from 'ember-modifier';
import type RouterService from '@ember/routing/router-service';

import ENV from 'irene/config/environment';
import {
  loadReactEmbed,
  type EmbedComponentOptions,
  type EmbedMountedComponent,
} from 'irene/utils/react-embed';

import type LoggerService from 'irene/services/logger';

interface ReactComponentArgs {
  /** Which React component to render. */
  name: string;

  /** What to render it with. */
  props?: Record<string, unknown>;

  /** Called when the component cannot be drawn, so the caller can say so in its place. */
  onFail?: () => void;
}

interface MountOptions extends EmbedComponentOptions {
  /** Called when the other app fails to fetch or draw the component. */
  onFail?: () => void;
}

interface ReactComponentModifierSignature {
  Element: HTMLElement;
  Args: { Named: ReactComponentArgs };
}

/**
 * Renders one React component into the element this modifies.
 *
 * Unlike a whole page, a component arrives with no router and no route of its
 * own — it takes props and renders. This app keeps its route, its template and
 * everything around it.
 */
export default class ReactComponentModifier extends Modifier<ReactComponentModifierSignature> {
  @service declare router: RouterService;
  @service declare logger: LoggerService;

  #component?: EmbedMountedComponent;
  #loading = false;

  /**
   * This app's resolved configuration, for the React side to read instead of
   * the values its own build would have frozen in.
   *
   * @returns Every configuration key this deployment actually set.
   */
  buildConfig(): Record<string, string> {
    return Object.fromEntries(
      Object.entries(ENV.ENVHandlerCONST.processENV).filter(
        (entry): entry is [string, string] => typeof entry[1] === 'string'
      )
    );
  }

  /**
   * Takes the placeholder down, leaving the other app's element behind.
   *
   * @param element - What this modifies, which holds the placeholder.
   * @param container - The element the other app renders into.
   */
  #takeDownPlaceholder(element: HTMLElement, container: HTMLElement) {
    for (const child of Array.from(element.children)) {
      if (child !== container) {
        child.remove();
      }
    }
  }

  modify(element: HTMLElement, _positional: [], named: ReactComponentArgs) {
    if (this.#component) {
      this.#component.update(named.props);

      return;
    }

    if (this.#loading) {
      return;
    }

    this.#loading = true;

    registerDestructor(this, () => this.#component?.destroy());

    const fail = () => {
      if (!isDestroyed(this)) {
        named.onFail?.();
      }
    };

    const mount = loadReactEmbed().then(({ mountIreneComponent }) => {
      if (isDestroyed(this)) {
        return;
      }

      /*
        The other app renders beside the block rather than over it. The block
        stays until that app says it has something to show, so one placeholder
        covers the whole wait: this bundle arriving, then the screen's own data
        loading.
      */
      const container = document.createElement('div');

      element.append(container);

      const options: MountOptions = {
        name: named.name,
        props: named.props,
        config: this.buildConfig(),
        version: String(ENV.version),
        onReady: () => this.#takeDownPlaceholder(element, container),
        onFail: fail,

        /*
          A screen may cover several of this app's routes. When it opens one this app
          serves from another route, this app transitions there itself, so its own
          routing, its page title and its side navigation follow the reader rather than
          staying on the route the screen was mounted from.
        */
        onNavigate: (address: string) => {
          if (address !== this.router.currentURL) {
            this.router.transitionTo(address);
          }
        },
      };

      this.#component = mountIreneComponent(container, options);
    });

    mount.catch((error: unknown) => {
      this.logger.error(error);
      fail();
    });
  }
}
