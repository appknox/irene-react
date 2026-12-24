import type { SbomTarget } from '@/features/sbom/contexts/navigation-context';

/**
 * The address of an SBOM page in the standalone app, which is also irene's own.
 *
 * Plain strings rather than `FileRouteTypes['to']`: the app-scans and component-details routes
 * are added by later tasks, and these paths exist before them.
 *
 * @param target - The page.
 * @returns Its path, whether or not this app has a route for it yet.
 */
export function sbomPath(target: SbomTarget): string {
  switch (target.page) {
    case 'apps':
      return '/dashboard/sbom/apps';

    case 'inventory':
      return '/dashboard/sbom/component-inventory';

    case 'appScans':
      return `/dashboard/sbom/apps/${target.projectId}/scans`;

    case 'scanDetails':
      return `/dashboard/sbom/apps/${target.projectId}/scans/${target.fileId}`;

    case 'componentDetails':
      return `/dashboard/sbom/apps/${target.projectId}/scans/${target.fileId}/components/${target.componentId}/${target.parentId}/${target.tab}`;

    case 'componentInsights': {
      const query = target.vulnerabilityId
        ? `?vuln=${encodeURIComponent(target.vulnerabilityId)}`
        : '';

      return `/dashboard/sbom/apps/${target.projectId}/scans/${target.fileId}/components/${target.componentId}/${target.parentId}/insights${query}`;
    }

    case 'file':
      return `/dashboard/file/${target.fileId}`;
  }
}
