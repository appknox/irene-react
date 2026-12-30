import { akMT } from '@irene/translations/intl';
import type { RouterPageTitleContext } from '@/router';

/** A match below the SBOM layout route, or its own: `hasSbom` is absent until its guard answers. */
interface SbomPageTitleContext extends RouterPageTitleContext {
  context: RouterPageTitleContext['context'] & { hasSbom?: boolean };
}

/**
 * Names the browser tab for an SBOM page, which is drawn only with the feature. Without it the
 * upselling stands at the page's address, and the page adds nothing to the tab.
 *
 * @param title - The page's own title.
 * @returns The title for the route's `pageTitle`, empty without the feature.
 */
export const sbomRouteTitle =
  (title: () => string) =>
  ({ context }: SbomPageTitleContext) =>
    context.hasSbom ? title() : '';

/**
 * The browser tab's name for the upselling. With the feature it is empty, since every SBOM page
 * names the module in its own title.
 *
 * @param match - The layout route's match, whose guard says whether the feature is there.
 * @returns The title for the layout route's `pageTitle`.
 */
export const sbomUpsellingTitle = ({ context }: SbomPageTitleContext) =>
  context.hasSbom === false ? akMT('SBOM') : '';
