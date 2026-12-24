import type { SbomVulnerabilityAudit } from '@irene/api/services/sbom';

import { isReachableOrPotentialFinding } from './reachability';
import { WITNESS_OWNER, witnessPathItems, type WitnessItem } from './witness-path';

type Frame = Pick<WitnessItem, 'packageName'> & { owner: { kind: string } | null | undefined };

/** A way into the library: the entry point, and the app's own caller when it is known. */
export interface RetestRoute {
  entry: string;
  caller: string | null;
  /** The vulnerabilities reached this way, as one text. */
  advisories: string;
}

/** Whether a frame is the library's: by its owner when it has one, else by its package. */
function isLibraryFrame({ owner, packageName }: Frame, libraryPackage: string | null) {
  if (owner?.kind) {
    return owner.kind === WITNESS_OWNER.COMPONENT;
  }

  return !!libraryPackage && !!packageName && `${packageName}.`.startsWith(`${libraryPackage}.`);
}

/** The first frame of the library, -1 when no frame can be told to be its. */
export const libraryEntryIndex = (frames: Frame[], libraryPackage: string | null) =>
  frames.findIndex((frame) => isLibraryFrame(frame, libraryPackage));

/**
 * The app's frame that calls the library, `null` when that is the entry point
 * itself or cannot be told. Guessing would name a method of the library as
 * the app's.
 *
 * @param frames - The path, in order.
 * @param libraryPackage - The package of the library, for frames without an owner.
 */
export function appCallerIndex(frames: Frame[], libraryPackage: string | null) {
  const libraryIndex = libraryEntryIndex(frames, libraryPackage);

  const lastAppIndex = frames
    .slice(0, Math.max(libraryIndex, 0))
    .map(({ owner }) => owner?.kind)
    .lastIndexOf(WITNESS_OWNER.APP);

  const index = lastAppIndex === -1 ? libraryIndex - 1 : lastAppIndex;

  return index > 0 ? index : null;
}

/** The way into the library for one vulnerability, `null` without a path to it. */
function routeOf({ reachability }: SbomVulnerabilityAudit, libraryPackage: string | null) {
  const frames = isReachableOrPotentialFinding(reachability) ? witnessPathItems(reachability) : [];
  const [entry] = frames;

  if (!entry) {
    return null;
  }

  const callerIndex = appCallerIndex(frames, libraryPackage);

  return {
    entry: entry.shortDisplay,
    caller: callerIndex === null ? null : (frames[callerIndex]?.shortDisplay ?? null),
  };
}

/**
 * The parts of the app to try after the upgrade, one row for each way in.
 *
 * @param audits - Every vulnerability of the component.
 * @param libraryPackage - The package of the component, when its ecosystem gives one.
 */
export function retestRoutes(
  audits: SbomVulnerabilityAudit[],
  libraryPackage: string | null
): RetestRoute[] {
  const rows = new Map<string, Omit<RetestRoute, 'advisories'> & { ids: string[] }>();

  for (const audit of audits) {
    const route = routeOf(audit, libraryPackage);

    if (route) {
      const key = `${route.entry}|${route.caller ?? ''}`;
      const row = rows.get(key) ?? { ...route, ids: [] };

      row.ids.push(audit.vulnerability.vulnerabilityId);
      rows.set(key, row);
    }
  }

  return [...rows.values()].map(({ ids, ...route }) => ({
    ...route,
    advisories: ids.filter(Boolean).join(', '),
  }));
}
