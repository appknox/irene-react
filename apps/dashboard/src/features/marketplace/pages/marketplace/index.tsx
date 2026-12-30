import {
  getMarketplaceIntegrations,
  getMarketplacePlugins,
  type MarketplaceItem,
} from '@/features/marketplace/items';

import { akMT } from '@irene/translations/intl';
import { AkTypography } from '@irene/ui/ak-typography';
import { MarketplaceCard } from '@/features/marketplace/components/marketplace-card';

interface MarketplaceSectionProps {
  id: string;
  title: string;
  description: string;
  items: MarketplaceItem[];
}

/** One group of tools: what they are for, and a card for each. */
function MarketplaceSection({ id, title, description, items }: Readonly<MarketplaceSectionProps>) {
  return (
    <section
      className="flex flex-col rounded-sm border border-border bg-background shadow-3"
      aria-labelledby={`marketplace-${id}`}
    >
      {/* The heading band sits on the tiles rather than above a card of its own. */}
      <div className="flex flex-col justify-center gap-1 border-b border-border px-5 py-3.5">
        <AkTypography tag="h2" variant="h5" id={`marketplace-${id}`}>
          {title}
        </AkTypography>

        <AkTypography variant="body2" color="textSecondary">
          {description}
        </AkTypography>
      </div>

      <ul className="grid gap-3.5 p-5.25 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {items.map((item) => (
          <li key={item.id}>
            <MarketplaceCard item={item} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * The marketplace: the CI/CD plugins that scan each build, and the tools that
 * hear about what a scan found.
 */
export function MarketplacePage() {
  return (
    <div
      className="min-h-[calc(100vh-56px)] bg-background-subtle px-6 pt-4 pb-6"
      data-test-marketplace
    >
      <div className="mx-auto flex w-full max-w-300 flex-col gap-5.25">
        <header
          className="
            flex flex-col justify-center gap-1 rounded-sm border border-border bg-background px-5
            py-3.5 shadow-3
          "
          data-test-marketplace-page-header
        >
          <AkTypography tag="h1" variant="h5">
            {akMT('marketplace')}
          </AkTypography>

          <AkTypography variant="body2" color="textSecondary">
            {akMT('marketplacePageSubtitle')}
          </AkTypography>
        </header>

        <MarketplaceSection
          id="plugins"
          title={akMT('plugins')}
          description={akMT('marketplacePluginDesc')}
          items={getMarketplacePlugins()}
        />

        <MarketplaceSection
          id="integrations"
          title={akMT('integration')}
          description={akMT('marketplaceIntegrationDesc')}
          items={getMarketplaceIntegrations()}
        />
      </div>
    </div>
  );
}
