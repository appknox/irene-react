import { createContext, use } from 'react';

/** Where an SBOM screen can send the user. */
export type SbomTarget =
  | { page: 'apps' }
  | { page: 'inventory' }
  | { page: 'appScans'; projectId: string }
  | { page: 'scanDetails'; projectId: string; fileId: string }
  | {
      page: 'componentDetails';
      projectId: string;
      fileId: string;
      componentId: string;
      parentId: string;
      tab: 'overview' | 'vulnerabilities';
    }
  | {
      page: 'componentInsights';
      projectId: string;
      fileId: string;
      componentId: string;
      parentId: string;
      /** The advisory the insights open at. */
      vulnerabilityId?: string;
    }
  /** The file's own page, which is outside the SBOM module. */
  | { page: 'file'; fileId: string };

/** How a screen links to another and opens it, which only whatever hosts the module can answer. */
export interface SbomNavigation {
  /** The address of the target, for a link. */
  hrefOf(target: SbomTarget): string;
  /** Moves to the target; `replace` leaves no history entry. */
  open(target: SbomTarget, opts?: { replace?: boolean }): void;
}

/*
  The module is embedded as one screen with its own router, and the standalone
  routes host it too, so each supplies the implementation. A screen reached
  outside a provider has nowhere to send the user, which is a wiring mistake.
*/
const SbomNavigationContext = createContext<SbomNavigation | null>(null);

/** Supplies how the host links to and opens SBOM targets. */
export const SbomNavigationProvider = SbomNavigationContext.Provider;

/**
 * How this screen links to and opens another.
 *
 * @throws When no provider is above it.
 */
export function useSbomNavigation(): SbomNavigation {
  const navigation = use(SbomNavigationContext);

  if (navigation === null) {
    throw new Error('useSbomNavigation needs a SbomNavigationProvider above it.');
  }

  return navigation;
}
