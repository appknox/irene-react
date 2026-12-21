import type { SbomComponent } from '@irene/api/services/sbom';

/**
 * The package URL of a component, as the tree and the details page build it:
 * `pkg:{ecosystem}/{group/}{name}@{version}`.
 *
 * The reference is `ecosystem:name` or `ecosystem:group:name`, so the group
 * is the middle part of a three-part reference only.
 */
export function componentPurl(component: Pick<SbomComponent, 'bomRef' | 'name' | 'version'>) {
  const parts = component.bomRef.split(':').filter(Boolean);
  const ecosystem = parts[0] || 'generic';
  const group = parts.length === 3 ? parts[1] : '';
  const groupPrefix = group ? `${group}/` : '';
  const versionSuffix = component.version ? `@${component.version}` : '';

  return `pkg:${ecosystem}/${groupPrefix}${component.name}${versionSuffix}`;
}

/**
 * The reference a component list row shows. The reference has no version
 * (`maven::group:artifact`), so the version is appended; one that already
 * ends in a version is shown as it is.
 */
export function componentListPurl(component: Pick<SbomComponent, 'bomRef' | 'name' | 'version'>) {
  const bomRef = component.bomRef.trim();
  const version = component.version.trim().replace(/(^")|("$)/g, '');
  const base = bomRef || component.name || '-';

  if (!bomRef || !version || /@[^/@]+$/.test(bomRef)) {
    return base;
  }

  return `${bomRef}@${version}`;
}
