import type { SbomReachabilityFinding } from '@irene/api/services/sbom';
import { formatDexSignature, parseDexSignature } from './dex-signature';

type WitnessNode = NonNullable<SbomReachabilityFinding['witness_nodes']>[number];
type WitnessEdge = NonNullable<SbomReachabilityFinding['witness_path']>[number];

/** Who a frame belongs to, as the engine resolved it. */
export const WITNESS_OWNER = {
  APP: 'APP',
  COMPONENT: 'COMPONENT',
  PLATFORM: 'PLATFORM',
} as const;

/** One method on the path from the app to the vulnerable function. */
export interface WitnessItem {
  signature: string;
  /** The whole signature, as Java writes it. */
  display: string;
  /** `Class.method()`, with the package beside it. */
  shortDisplay: string;
  packageName: string | null;
  /** How the frame is reached, when that is not a direct call. */
  edgeType: string | null;
  note: string | null;
  owner: WitnessNode['owner'] | null;
}

/** Neighbouring frames that one owner has. */
export interface WitnessGroup<Item extends WitnessItem = WitnessItem> {
  kind: string | null;
  label: string | null;
  items: Item[];
}

/**
 * A method as `Class.method()`, with its package apart.
 *
 * A DEX signature is read raw, so the `$` of a nested class stays. A symbol
 * without a dot, such as a mangled Swift one, is shown whole.
 *
 * @param signature - The method as the engine names it.
 */
export function shortSignature(signature: string) {
  const dex = parseDexSignature(signature);
  const segments = dex ? dex.owner.split('/') : (signature.split('(', 1)[0] ?? '').split('.');

  if (!dex && segments.length < 2) {
    return { packageName: null, display: signature };
  }

  const name = dex ? dex.name : segments.pop();
  const className = segments.pop() ?? '';
  const method = name === '<init>' && dex ? className : name;

  return { packageName: segments.join('.') || null, display: `${className}.${method}()` };
}

/** The frames of a path sent as edges: the first caller, then every callee. */
function nodesFromEdges(path: WitnessEdge[]): WitnessNode[] {
  const callees = path.map(({ callee, edge_type }) => ({ signature: callee, edge_type }));

  return [{ signature: path[0]?.caller ?? '' }, ...callees];
}

function toItem({ signature, edge_type: edgeType, note, owner }: WitnessNode): WitnessItem {
  const { packageName, display: shortDisplay } = shortSignature(signature);

  return {
    signature,
    display: formatDexSignature(signature),
    shortDisplay,
    packageName,
    edgeType: edgeType && edgeType !== 'DIRECT' ? edgeType : null,
    note: note ?? null,
    owner: owner ?? null,
  };
}

/**
 * The frames from the app's entry point to the vulnerable function.
 *
 * `witness_nodes` carry notes and owners. A backend without them sends only
 * the edges, and the path then has neither.
 *
 * @param finding - The reachability of one vulnerability.
 */
export function witnessPathItems(finding?: SbomReachabilityFinding | null): WitnessItem[] {
  const nodes = finding?.witness_nodes?.length
    ? finding.witness_nodes
    : nodesFromEdges(finding?.witness_path ?? []);

  return nodes.filter(({ signature }) => signature).map(toItem);
}

/**
 * The path cut where its owner changes. Frames nobody owns make one group
 * without a kind or a label, which is drawn as a plain path.
 *
 * @param items - The frames, in order.
 */
export function groupByOwner<Item extends WitnessItem>(items: Item[]): WitnessGroup<Item>[] {
  const groups: WitnessGroup<Item>[] = [];

  for (const item of items) {
    const kind = item.owner?.kind ?? null;
    const label = item.owner?.label ?? null;
    const last = groups.at(-1);

    if (last?.kind === kind && last.label === label) {
      last.items.push(item);
    } else {
      groups.push({ kind, label, items: [item] });
    }
  }

  return groups;
}

/**
 * The last frame of the app's before control leaves it, which is where the
 * app's own code can be changed; -1 when the owners are unknown or the path
 * never leaves the app.
 *
 * @param items - The frames, in order.
 */
export const fixHereIndex = (items: WitnessItem[]) =>
  items.reduce((found, { owner }, index) => {
    const next = items[index + 1];
    const leavesApp = !!next && next.owner?.kind !== WITNESS_OWNER.APP;

    return owner?.kind === WITNESS_OWNER.APP && leavesApp ? index : found;
  }, -1);

/** A frame as the call path draws it. */
export interface CallPathStep extends WitnessItem {
  index: number;
  isEntry: boolean;
  isFixHere: boolean;
  /** The vulnerable function itself. A path of one frame has only its entry. */
  isTarget: boolean;
  /** `hollow` for a frame the path only passes through. */
  marker: 'hollow' | 'milestone' | 'vulnerable';
  /** How the frame is reached, in words, when that is not a direct call. */
  edgeLabel: string | null;
}

/**
 * The frames of the call path, with the places a reader looks for marked.
 *
 * @param finding - The reachability of one vulnerability.
 */
export function callPathSteps(finding?: SbomReachabilityFinding | null): CallPathStep[] {
  const items = witnessPathItems(finding);
  const fixIndex = fixHereIndex(items);

  return items.map((item, index) => {
    const isEntry = index === 0;
    const isFixHere = index === fixIndex;
    const isTarget = !isEntry && index === items.length - 1;
    const passedMarker = isEntry || isFixHere ? 'milestone' : 'hollow';

    return {
      ...item,
      index,
      isEntry,
      isFixHere,
      isTarget,
      marker: isTarget ? 'vulnerable' : passedMarker,
      edgeLabel: item.edgeType?.replaceAll('_', ' ').toLowerCase() ?? null,
    };
  });
}
