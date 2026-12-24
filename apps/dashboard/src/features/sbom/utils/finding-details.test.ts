import { faker } from '@faker-js/faker';
import { describe, expect, it } from 'vitest';

import {
  buildEdgesFinding,
  buildFrame,
  buildInconclusiveFinding,
  buildNotReachableFinding,
  buildOwnedFinding,
  buildPotentialFinding,
  buildWitnessPath,
} from '@tests/factories';

import {
  blockerCategory,
  findingBlockers,
  findingExplanation,
  isTargetCallStatusUnknown,
  shouldShowReachabilityDetail,
  splitFindingTargets,
  splitNarrative,
} from './finding-details';

const PATH = buildWitnessPath([buildFrame(), buildFrame()]);

/** Two targets that differ in name only. */
const [FIRST, SECOND] = [{ label: 'first' }, { label: 'second' }];

describe('shouldShowReachabilityDetail', () => {
  const quiet = { blockers: [], target: null, witness_path: [] };

  it.each([
    ['no finding', null, false],
    ['an undecided finding with nothing to say', buildInconclusiveFinding(quiet), false],
    [
      'an unsupported finding with nothing to say',
      buildInconclusiveFinding({ ...quiet, verdict: 'UNSUPPORTED' }),
      false,
    ],
    ['a finding without a verdict', buildInconclusiveFinding({ ...quiet, verdict: '' }), false],
    ['an undecided finding with a blocker', buildInconclusiveFinding(), true],
    [
      'an undecided finding with a target',
      buildInconclusiveFinding({ ...quiet, target: buildFrame().signature }),
      true,
    ],
    [
      'an undecided finding with a path',
      buildInconclusiveFinding({ ...quiet, witness_path: PATH }),
      true,
    ],
    ['a decided finding with nothing else', buildNotReachableFinding(quiet), true],
    [
      'a verdict the client does not know',
      buildInconclusiveFinding({ ...quiet, verdict: 'A_NEW_VERDICT' }),
      true,
    ],
  ])('answers for %s', (_, finding, shown) => {
    expect(shouldShowReachabilityDetail(finding)).toBe(shown);
  });

  it('hides a finding whose blockers were not sent', () => {
    expect(shouldShowReachabilityDetail({ verdict: 'UNKNOWN' })).toBe(false);
  });
});

describe('blockerCategory', () => {
  it.each([
    ['TARGET_DATA_MISSING', 'noTargetData'],
    ['TARGET_NOT_OBSERVED', 'notInBinary'],
    ['COMPONENT_CODE_NOT_OBSERVED', 'notInBinary'],
    ['IOS_TARGET_SYMBOL_NOT_OBSERVED', 'notInBinary'],
    ['IOS_TARGET_SYMBOL_AMBIGUOUS', 'ambiguousSymbol'],
    ['IOS_ENTRY_ROOT_NOT_OBSERVED', 'iosEntryPoint'],
    ['IOS_DIRECT_CALL_PATH_NOT_FOUND', 'iosIndirectCalls'],
    ['IOS_INDIRECT_DISPATCH_UNMODELED', 'iosIndirectCalls'],
    ['R8_INLINING_UNRESOLVED', 'obfuscation'],
    ['R8_MAPPING_SOMETHING', 'obfuscation'],
    ['REFLECTION_METHOD_DYNAMIC', 'dynamicCode'],
    ['DYNAMIC_CODE_LOADING', 'dynamicCode'],
    ['NESTED_DEX_LOADER_MISMATCH', 'dynamicCode'],
    ['JNI_REGISTER_NATIVES', 'nativeBoundary'],
    ['FLUTTER_CHANNEL_METHOD_CALL_UNRESOLVED', 'framework'],
    ['HERMES_ANALYSIS_FAILED', 'framework'],
    ['REACT_NATIVE_BUNDLE_CALL_UNRESOLVED', 'framework'],
    ['TARGET_CAPABILITY_IDENTITY_ONLY', 'limitedEvidence'],
    ['TARGET_CAPABILITY_NOT_NEGATIVE_COMPLETE', 'limitedEvidence'],
    ['ARTIFACT_NOT_MATERIALIZED', 'artifact'],
    ['INSTALLED_SPLIT_SET_MISSING', 'artifact'],
    ['INSUFFICIENT_MEMORY', 'resourceLimit'],
    ['HERMES_BUNDLE_SIZE_LIMIT_EXCEEDED', 'resourceLimit'],
    ['HERMESC_TIMEOUT', 'resourceLimit'],
    ['SOME_NEW_CODE', 'other'],
  ])('files %s under %s', (code, category) => {
    expect(blockerCategory(code)).toBe(category);
  });
});

describe('findingBlockers', () => {
  it('keeps the first code of each category', () => {
    const blockers = [
      'IOS_DIRECT_CALL_PATH_NOT_FOUND',
      'IOS_INDIRECT_DISPATCH_UNMODELED',
      'JNI_REGISTER_NATIVES',
    ];

    expect(findingBlockers(buildInconclusiveFinding({ blockers }))).toEqual([
      { code: blockers[0], category: 'iosIndirectCalls' },
      { code: blockers[2], category: 'nativeBoundary' },
    ]);
  });

  it('is empty when the only blocker is missing target data', () => {
    const only = buildInconclusiveFinding({ blockers: ['TARGET_DATA_MISSING'] });

    const withAnother = buildInconclusiveFinding({
      blockers: ['TARGET_DATA_MISSING', 'JNI_REGISTER_NATIVES'],
    });

    expect(findingBlockers(only)).toEqual([]);
    expect(findingBlockers(withAnother)).toHaveLength(2);
  });

  it.each([
    ['confirmed', buildOwnedFinding],
    ['potential', buildPotentialFinding],
    ['not reachable', buildNotReachableFinding],
  ])('is empty for a %s finding, which keeps its blockers for support', (_, build) => {
    expect(findingBlockers(build({ blockers: ['JNI_REGISTER_NATIVES'] }))).toEqual([]);
  });

  it('is empty without a finding or without blockers', () => {
    expect(findingBlockers(null)).toEqual([]);
    expect(findingBlockers({ verdict: 'UNKNOWN' })).toEqual([]);
  });
});

describe('splitFindingTargets', () => {
  it('splits on has_witness when the backend sends it', () => {
    const called = { ...SECOND, has_witness: true };
    const uncalled = { ...FIRST, has_witness: false };

    expect(splitFindingTargets(buildOwnedFinding({ targets: [uncalled, called] }))).toEqual({
      called: [called],
      alsoAffected: [uncalled],
    });
  });

  it('counts the first target as called only when a path exists', () => {
    const targets = [FIRST, SECOND];

    expect(splitFindingTargets(buildEdgesFinding({ targets }))).toEqual({
      called: [FIRST],
      alsoAffected: [SECOND],
    });

    expect(splitFindingTargets(buildEdgesFinding({ targets, witness_path: [] }))).toEqual({
      called: [],
      alsoAffected: targets,
    });
  });

  it('is empty without targets', () => {
    const empty = { called: [], alsoAffected: [] };

    expect(splitFindingTargets(null)).toEqual(empty);
    expect(splitFindingTargets(buildOwnedFinding({ targets: [] }))).toEqual(empty);
  });
});

describe('isTargetCallStatusUnknown', () => {
  it.each([
    ['an undecided finding, path or not', buildInconclusiveFinding({ witness_path: PATH }), true],
    [
      'an undecided exposure over a reachable verdict',
      buildEdgesFinding({ exposure: 'UNKNOWN' }),
      true,
    ],
    [
      'a potential finding nobody traced',
      buildPotentialFinding({ targets: [{ ...FIRST, has_witness: false }] }),
      true,
    ],
    ['a finding with neither path nor targets', { verdict: 'REACHABLE' }, true],
    ['a traced finding', buildEdgesFinding(), false],
    [
      'a finding whose target has a witness',
      buildEdgesFinding({ witness_path: [], targets: [{ ...FIRST, has_witness: true }] }),
      false,
    ],
    ['a proven absence', buildNotReachableFinding(), false],
    ['no finding', null, false],
  ])('answers for %s', (_, finding, unknown) => {
    expect(isTargetCallStatusUnknown(finding)).toBe(unknown);
  });
});

describe('splitNarrative', () => {
  const behavior = faker.lorem.sentence();
  const detail = faker.lorem.sentence();

  it.each([
    [
      'both labelled halves',
      `App behavior: ${behavior}\n\nAnalyst assessment: ${detail}`,
      { behavior, detail },
    ],
    ['a behavior half alone', `App behavior: ${behavior}`, { behavior, detail: null }],
    ['text without a label', behavior, { behavior, detail: null }],
    [
      'several paragraphs of one half',
      `${behavior}\n \n\n${detail}`,
      { behavior: `${behavior}\n\n${detail}`, detail: null },
    ],
    ['an analyst half alone', `Analyst assessment: ${detail}`, { behavior: '', detail }],
    ['blank text', '   ', null],
    ['nothing', null, null],
  ])('splits %s', (_, narrative, split) => {
    expect(splitNarrative(narrative)).toEqual(split);
  });
});

describe('findingExplanation', () => {
  const [narrative, reasoning, other] = [
    faker.lorem.sentence(),
    faker.lorem.sentence(),
    faker.lorem.sentence(),
  ];

  it('takes the target with a witness before an earlier one without', () => {
    const targets = [
      { reasoning: other, has_witness: false },
      { narrative, reasoning, has_witness: true },
    ];

    expect(findingExplanation(buildOwnedFinding({ targets }))).toEqual({
      narrative,
      reasoning,
    });
  });

  it('passes over a witness target with nothing to say', () => {
    const targets = [{ has_witness: true }, { reasoning }];

    expect(findingExplanation(buildOwnedFinding({ targets })).reasoning).toBe(reasoning);
  });

  it('takes the reasoned target that carries the verdict of the finding, else the first reasoned one', () => {
    const undecided = { reasoning: other, verdict: 'UNKNOWN' };
    const matching = { reasoning, verdict: 'POTENTIALLY_REACHABLE' };

    expect(
      findingExplanation(buildPotentialFinding({ targets: [undecided, matching] })).reasoning
    ).toBe(reasoning);

    expect(
      findingExplanation(buildNotReachableFinding({ targets: [undecided, matching] })).reasoning
    ).toBe(other);
  });

  it('falls back to the first target with an explanation, as the narrative', () => {
    const targets = [{ explanation: null }, { explanation: narrative }];

    expect(findingExplanation(buildPotentialFinding({ targets }))).toEqual({
      narrative,
      reasoning: null,
    });
  });

  it('does not repeat the explanation of a target that has reasoning', () => {
    const targets = [{ explanation: other, reasoning, has_witness: true }];

    expect(findingExplanation(buildPotentialFinding({ targets }))).toEqual({
      narrative: null,
      reasoning,
    });
  });

  it('is empty when no target says anything', () => {
    const empty = { narrative: null, reasoning: null };

    expect(findingExplanation(buildPotentialFinding({ targets: [FIRST] }))).toEqual(empty);
    expect(findingExplanation(null)).toEqual(empty);
  });
});
