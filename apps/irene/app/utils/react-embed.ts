import {
  EMBED_ASSET_BASE,
  loadEmbedScript,
} from 'irene/utils/load-embed-script';

/* The React side's bundle, fetched when a screen it draws is first opened. */
const EMBED_URL = `${EMBED_ASSET_BASE}/embed.js`;

export interface EmbedComponentOptions {
  name: string;
  props?: Record<string, unknown>;
  config?: Record<string, string>;
  version?: string;

  /** Called once the screen has content, so the caller can take its placeholder down. */
  onReady?: () => void;

  /** Called when the screen opens an address this app serves from another of its routes. */
  onNavigate?: (address: string) => void;
}

export interface EmbedMountedComponent {
  update(props?: Record<string, unknown>): void;
  destroy(): void;
}

interface ReactEmbed {
  mountIreneComponent(
    element: HTMLElement,
    options: EmbedComponentOptions
  ): EmbedMountedComponent;
}

/**
 * Fetches the React side's bundle, once per page load.
 *
 * @returns What the bundle exports, shared by every caller.
 */
export function loadReactEmbed(): Promise<ReactEmbed> {
  return loadEmbedScript<ReactEmbed>(EMBED_URL, {
    publishedAs: '__ireneEmbed',
    isModule: true,
  });
}
