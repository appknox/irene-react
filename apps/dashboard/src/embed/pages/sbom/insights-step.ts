import { useEffect, useRef } from 'react';

import { readTrail, saveTrail } from '@irene/ui/ak-route-breadcrumbs/helpers';
import { sbomPath } from '@/features/sbom/utils/paths';

const INSIGHTS_ROUTE = 'authenticated.dashboard.sbom.component-insights';

/** The insights that are open. */
interface OpenInsights {
  projectId: string;
  fileId: string;
  componentId: string;
  parentId: string;
  /** Left out where the address names none. */
  vulnerabilityId?: string;
}

/** Writes where the insights are into their step, where the recorded trail still ends at it. */
function recordInsightsStep(insights: OpenInsights) {
  const trail = readTrail();
  const last = trail?.items.at(-1);

  if (trail?.route !== INSIGHTS_ROUTE || last?.route !== INSIGHTS_ROUTE) {
    return;
  }

  /* The step names the project, the scan, the component and its parent. */
  const [componentId, parentId] = last.models?.slice(-2) ?? [];

  if (componentId === insights.componentId && parentId === insights.parentId) {
    const to = sbomPath({ page: 'componentInsights', ...insights });

    saveTrail(INSIGHTS_ROUTE, [...trail.items.slice(0, -1), { ...last, to }]);
  }
}

/**
 * Leaves the vulnerability the reader had open in the recorded trail.
 *
 * irene is not told as the reader pages, and after Back the address is already
 * another page's, so the trail is where its `SbomTrailRoute` reads what the
 * step returns to. Written only as the page is left, since the drawn trail
 * records itself again on every render.
 *
 * @param insights - The component, its parent and the open vulnerability.
 */
export function useInsightsStep(insights: OpenInsights) {
  const open = useRef(insights);

  useEffect(() => {
    open.current = insights;
  });

  useEffect(() => () => recordInsightsStep(open.current), []);
}
