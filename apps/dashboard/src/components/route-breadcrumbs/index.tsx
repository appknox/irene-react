import { Link } from '@tanstack/react-router';

import { AkBreadcrumbs, type AkBreadcrumb } from '@irene/ui/ak-breadcrumbs';
import { useRouteTrail } from '@/components/route-breadcrumbs/store';

/**
 * The trail of the pages walked to reach this one, each a link back to it.
 *
 * What it shows is whatever the pages registered with `useRegisterCrumb`, so a
 * page states its own crumb and never the line above it.
 *
 * @param props.className - Added to the trail's own classes.
 */
export function AkRouteBreadcrumbs({ className }: Readonly<{ className?: string }>) {
  const trail = useRouteTrail();

  if (trail.length === 0) {
    return null;
  }

  const items: AkBreadcrumb[] = trail.map((crumb, step) => ({
    title: crumb.title,
    link:
      crumb.link && step < trail.length - 1 ? (
        <Link {...crumb.link}>{crumb.title}</Link>
      ) : undefined,
  }));

  return <AkBreadcrumbs items={items} className={className} />;
}
