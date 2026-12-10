import { isDestroyed, registerDestructor } from '@ember/destroyable';
import { addObserver, removeObserver } from '@ember/object/observers';
import { service } from '@ember/service';
import Modifier from 'ember-modifier';

import ENV from 'irene/config/environment';
import type RealtimeService from 'irene/services/realtime';
import {
  loadReactEmbed,
  type EmbedMountedComponent,
  type ReactEmbed,
} from 'irene/utils/react-embed';

/** A counter on this app's realtime service, which is what a signal names. */
export type RealtimeSignal = keyof RealtimeService;

interface ReactComponentArgs {
  /** Which React component to render. */
  name: string;

  /** What to render it with. */
  props?: Record<string, unknown>;

  /**
   * Which realtime counters the component needs, named as this app tracks them,
   * e.g. `PrivacyReportCounter`.
   */
  signals?: RealtimeSignal[];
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
 *
 * That includes the socket. The counters a component names are forwarded to it
 * as they arrive here, rather than the other app opening a second connection to
 * the room this one is already listening to.
 */
export default class ReactComponentModifier extends Modifier<ReactComponentModifierSignature> {
  @service declare realtime: RealtimeService;

  #component?: EmbedMountedComponent;
  #loading = false;
  #props?: Record<string, unknown>;
  #watched: RealtimeSignal[] = [];
  #embed?: ReactEmbed;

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

  /**
   * Forwards one counter to the other app as its own kind of signal.
   *
   * Nothing to tell before the bundle arrives, and nothing is drawn yet either.
   *
   * @param _sender - The service the counter is on, which this app supplies.
   * @param key - The counter that changed, which is what the signal is named.
   */
  #forward(_sender: RealtimeService, key: string) {
    this.#embed?.raiseWebsocketSignal(key);
  }

  /**
   * Listens for the counters a component asked for, and stops listening for the rest.
   *
   * @param signals - The counters the component needs.
   */
  #watch(signals: RealtimeSignal[]) {
    for (const signal of this.#watched) {
      if (!signals.includes(signal)) {
        removeObserver(this.realtime, signal, this, this.#forward);
      }
    }

    for (const signal of signals) {
      if (!this.#watched.includes(signal)) {
        addObserver(this.realtime, signal, this, this.#forward);
      }
    }

    this.#watched = signals;
  }

  modify(element: HTMLElement, _positional: [], named: ReactComponentArgs) {
    /* Kept for the mount below, which runs once the bundle lands rather than now. */
    this.#props = named.props;

    this.#watch(named.signals ?? []);

    if (this.#component) {
      this.#component.update(this.#props);

      return;
    }

    if (this.#loading) {
      return;
    }

    this.#loading = true;

    registerDestructor(this, () => {
      this.#watch([]);
      this.#component?.destroy();
    });

    void loadReactEmbed().then((embed) => {
      if (isDestroyed(this)) {
        return;
      }

      this.#embed = embed;

      /*
        The other app renders beside the block rather than over it. The block
        stays until that app says it has something to show, so one placeholder
        covers the whole wait: this bundle arriving, then the screen's own data
        loading.
      */
      const container = document.createElement('div');

      element.append(container);

      /* Whatever they are by now: they may have changed while the bundle was on its way. */
      this.#component = embed.mountIreneComponent(container, {
        name: named.name,
        props: this.#props,
        config: this.buildConfig(),
        version: String(ENV.version),
        onReady: () => this.#takeDownPlaceholder(element, container),
      });
    });
  }
}
