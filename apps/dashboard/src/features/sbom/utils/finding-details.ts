import { isQuietReachabilityVerdict } from '@/relations/sbom/component';
import type { SbomReachabilityFinding } from '@irene/api/services/sbom';

import { findingDisplayVerdict, reachabilityTone } from './reachability';
import { witnessPathItems } from './witness-path';

type Finding = SbomReachabilityFinding | null | undefined;

/** One vulnerable function of a vulnerability. */
export type FindingTarget = NonNullable<SbomReachabilityFinding['targets']>[number];

/** Whether the finding has anything to show: a target, a path, a decided verdict or a blocker. */
export function shouldShowReachabilityDetail(finding: Finding): boolean {
  if (!finding) {
    return false;
  }

  return (
    !!finding.target ||
    !!finding.witness_path?.length ||
    !isQuietReachabilityVerdict(finding.verdict) ||
    !!finding.blockers?.length
  );
}

/** The engine's codes, grouped into what a customer can read. The first pattern that fits wins. */
const BLOCKER_CATEGORIES = [
  [
    /INSUFFICIENT_MEMORY|MEMORY_ADMISSION_DEFERRED|DEX_PARSER_MEMORY_PRESSURE|_LIMIT_EXCEEDED$|_TIMEOUT$/,
    'resourceLimit',
  ],
  [/TARGET_DATA_MISSING/, 'noTargetData'],
  [/^IOS_TARGET_SYMBOL_NOT_OBSERVED$/, 'notInBinary'],
  [/^IOS_TARGET_SYMBOL_AMBIGUOUS$/, 'ambiguousSymbol'],
  [/^IOS_ENTRY_ROOT_NOT_OBSERVED$/, 'iosEntryPoint'],
  [/^IOS_(?:DIRECT_CALL_PATH_NOT_FOUND|INDIRECT_DISPATCH_UNMODELED)$/, 'iosIndirectCalls'],
  [/TARGET_NOT_OBSERVED|COMPONENT_CODE_NOT_OBSERVED/, 'notInBinary'],
  [/^R8_/, 'obfuscation'],
  [
    /REFLECTION_|METHOD_HANDLE_|INVOKE_CUSTOM_|DYNAMIC_CODE_LOADING|NESTED_DEX_|PACKAGED_DEX_|DYNAMIC_CLASS_LOADERS/,
    'dynamicCode',
  ],
  [/^JNI_/, 'nativeBoundary'],
  [/FLUTTER_|DART_|HERMES|REACT_NATIVE_|REACT_METHOD_/, 'framework'],
  [/TARGET_CAPABILITY_/, 'limitedEvidence'],
  [/ARTIFACT_|INSTALLED_SPLIT_|AAB_|ANDROID_DELIVERY_VIEW_/, 'artifact'],
] as const;

/** What stopped the analysis, in the words a customer reads. */
export type BlockerCategory = (typeof BLOCKER_CATEGORIES)[number][1] | 'other';

/** The category of one engine code, `other` for a code the client does not know. */
export const blockerCategory = (code: string): BlockerCategory =>
  BLOCKER_CATEGORIES.find(([pattern]) => pattern.test(code))?.[1] ?? 'other';

/**
 * Why a finding is inconclusive: one entry per category, under its first code.
 *
 * A decided verdict, potential included, keeps its blockers for support only.
 * Missing target data on its own is what the explanation already says.
 *
 * @param finding - The reachability of one vulnerability.
 */
export function findingBlockers(finding: Finding) {
  const codes = finding?.blockers ?? [];
  const isOnlyMissingData = codes.length === 1 && codes[0] === 'TARGET_DATA_MISSING';

  if (finding?.verdict !== 'UNKNOWN' || isOnlyMissingData) {
    return [];
  }

  const byCategory = new Map<BlockerCategory, string>();

  for (const code of codes) {
    const category = blockerCategory(code);

    if (!byCategory.has(category)) {
      byCategory.set(category, code);
    }
  }

  return [...byCategory].map(([category, code]) => ({ category, code }));
}

/**
 * The vulnerable functions the app calls, and the ones it does not.
 *
 * A backend that sends no `has_witness` puts the function its path leads to
 * first, so that one counts as called when there is a path.
 *
 * @param finding - The reachability of one vulnerability.
 */
export function splitFindingTargets(finding: Finding) {
  const targets = finding?.targets ?? [];

  if (targets.some((target) => target.has_witness !== undefined)) {
    return {
      called: targets.filter((target) => target.has_witness),
      alsoAffected: targets.filter((target) => !target.has_witness),
    };
  }

  const calledCount = finding?.witness_path?.length ? 1 : 0;

  return { called: targets.slice(0, calledCount), alsoAffected: targets.slice(calledCount) };
}

/**
 * Whether nothing says which vulnerable functions are called: the finding is
 * undecided, or nobody traced a path. A proven absence is an answer.
 *
 * @param finding - The reachability of one vulnerability.
 */
export function isTargetCallStatusUnknown(finding: Finding): boolean {
  if (!finding) {
    return false;
  }

  const verdict = findingDisplayVerdict(finding);

  if (verdict === 'UNKNOWN') {
    return true;
  }

  if (reachabilityTone(verdict) === 'no-path') {
    return false;
  }

  return witnessPathItems(finding).length === 0 && !finding.targets?.some((t) => t.has_witness);
}

const BEHAVIOR_LABEL = 'App behavior:';
const DETAIL_LABEL = 'Analyst assessment:';

/**
 * The two halves of the engine's narrative: how the app behaves, and the
 * analyst's assessment, which quotes raw signatures. Text without a label
 * belongs to the first.
 *
 * @param narrative - The paragraphs as the engine wrote them.
 */
export function splitNarrative(narrative?: string | null) {
  const paragraphs = (narrative ?? '')
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  if (paragraphs.length === 0) {
    return null;
  }

  const isDetail = (paragraph: string) => paragraph.startsWith(DETAIL_LABEL);

  const join = (half: string[], label: string) =>
    half
      .map((text) => (text.startsWith(label) ? text.slice(label.length).trim() : text))
      .join('\n\n');

  return {
    behavior: join(
      paragraphs.filter((paragraph) => !isDetail(paragraph)),
      BEHAVIOR_LABEL
    ),
    detail: join(paragraphs.filter(isDetail), DETAIL_LABEL) || null,
  };
}

/** The target that speaks for the finding: the one with a path, else one of the same verdict. */
function explainedTarget(finding: Finding): FindingTarget | undefined {
  const targets = finding?.targets ?? [];

  return (
    targets.find((target) => target.has_witness && (target.narrative || target.reasoning)) ??
    targets.find((target) => target.reasoning && target.verdict === finding?.verdict) ??
    targets.find((target) => target.reasoning) ??
    targets.find((target) => target.explanation)
  );
}

/**
 * What the finding says of itself: the narrative above the call path, and the
 * reasoning behind the verdict.
 *
 * An older backend sends one `explanation`. It stands in for the narrative,
 * except beside a reasoning, which it would repeat.
 *
 * @param finding - The reachability of one vulnerability.
 */
export function findingExplanation(finding: Finding) {
  const target = explainedTarget(finding);
  const reasoning = target?.reasoning || null;
  const legacy = reasoning ? null : target?.explanation || null;

  return { narrative: target?.narrative || legacy, reasoning };
}
