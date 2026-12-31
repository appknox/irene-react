import { Link, useMatchRoute, type LinkOptions } from '@tanstack/react-router';
import { AkTabs, AkTabsBadge, AkTabsList, AkTabsTrigger } from '@irene/ui/ak-tabs';

/** One tab of a section: its label, and the route it opens. */
export interface RaspSectionTab {
  id: string;
  label: string;

  /** How many things the tab holds, drawn beside its label. */
  count?: string;

  /** Where the tab leads, built with `linkOptions` so the route is checked. */
  link: LinkOptions;
}

/** Props for `RaspSectionTabs`. */
interface RaspSectionTabsProps {
  label: string;
  tabs: RaspSectionTab[];
}

/**
 * The tab row of a section with sub-pages (IA.md): Installs' Installs, Quarantine and Health, an app's Overview and
 * Builds. It sits directly under `RaspSectionHeader`, and is the only tab row
 * RASP draws.
 *
 * Every tab is a link to its own route, so a sub-page has an address, the
 * browser's back steps between them, and the active tab is whichever route is
 * open rather than state of its own. A tab may lead out of its section, as an
 * app's Policy tab opens the Policy section for that app; it is then never
 * active.
 *
 * @example
 * <RaspSectionTabs
 *   label={akMT('rasp.installs.sections')}
 *   tabs={[
 *     { id: 'installs', label: akMT('rasp.installs.tabs.installs'), link: linkOptions({ to: '/dashboard/rasp/installs' }) },
 *     { id: 'health', label: akMT('rasp.installs.tabs.health'), link: linkOptions({ to: '/dashboard/rasp/installs/health' }) },
 *   ]}
 * />
 *
 * @param props.label - The row's accessible name, "<Section> sections" (an app's: "App sections").
 * @param props.tabs - The tabs, in order.
 */
export function RaspSectionTabs({ label, tabs }: Readonly<RaspSectionTabsProps>) {
  const matchRoute = useMatchRoute();
  const active = tabs.find((tab) => matchRoute({ ...tab.link, fuzzy: false }));

  return (
    <AkTabs value={active?.id ?? ''} activationMode="manual" data-test-rasp-section-tabs>
      <AkTabsList aria-label={label}>
        {tabs.map((tab) => (
          <AkTabsTrigger key={tab.id} value={tab.id} asChild>
            <Link {...tab.link} data-test-rasp-section-tab={tab.id}>
              {tab.label}
              {tab.count && <AkTabsBadge>{tab.count}</AkTabsBadge>}
            </Link>
          </AkTabsTrigger>
        ))}
      </AkTabsList>
    </AkTabs>
  );
}
