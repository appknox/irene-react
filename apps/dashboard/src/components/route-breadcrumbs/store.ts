import { createStore, useStore } from 'zustand';
import type { RouteCrumb } from '@/components/route-breadcrumbs/types';

interface RouteBreadcrumbsStore {
  trail: RouteCrumb[];
  setTrail: (trail: RouteCrumb[]) => void;
}

/**
 * The trail the page on screen shows, which the pages before it built.
 *
 * It is held here rather than derived from the URL because the trail records
 * how the reader arrived, which the URL does not say. It lives as long as the
 * tab; a reload starts the page on its own fallback trail.
 */
export const routeBreadcrumbsStore = createStore<RouteBreadcrumbsStore>((set) => ({
  trail: [],
  setTrail: (trail) => set({ trail }),
}));

/** The trail the page on screen shows. */
export const useRouteTrail = () => useStore(routeBreadcrumbsStore, (state) => state.trail);
