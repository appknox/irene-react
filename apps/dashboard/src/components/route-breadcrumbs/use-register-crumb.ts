import { useEffect } from 'react';

import { buildTrail } from '@/components/route-breadcrumbs/build-trail';
import { routeBreadcrumbsStore } from '@/components/route-breadcrumbs/store';
import type { RouteCrumb } from '@/components/route-breadcrumbs/types';

/**
 * Puts the page on the trail `AkRouteBreadcrumbs` draws.
 *
 * Called by the page itself, since the title and the link are made of what the
 * page has loaded. The trail is rebuilt whenever the page or its title changes,
 * which covers opening another app without leaving the route. A crumb with no
 * title yet is not registered: the page is still loading what it is called, and
 * a nameless step would be left in the trail for the pages after it to grow on.
 *
 * @param crumb - What this page is called, and how to get back to it.
 */
export function useRegisterCrumb(crumb: RouteCrumb) {
  const key = `${crumb.id}|${crumb.title}|${JSON.stringify(crumb.link ?? {})}`;

  useEffect(() => {
    if (!crumb.title) {
      return;
    }

    const { trail, setTrail } = routeBreadcrumbsStore.getState();

    setTrail(buildTrail(trail, crumb));

    /* The crumb is rebuilt on every render; `key` says when it has actually changed. */
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}
