import { akMT } from '@irene/translations/intl';
import type { RaspStatus } from '@/features/rasp/components/rasp-status-chip';

import type {
  ApiRaspEvalCaseRow,
  ApiRaspEvalEvidenceMetadata,
  ApiRaspEvalRunsFilter,
} from '@irene/api/services/rasp';

/** The source kinds the importer writes, a closed set. */
export const EVAL_SOURCE_KINDS = ['attacker', 'acceptance', 'manual'] as const;

/** The environment codes a run is recorded in. */
export const EVAL_ENVIRONMENTS = ['H', 'S', 'E', 'D', 'J', 'M'] as const;

/** The filter's value for every source kind or environment. */
export const EVAL_ANY = 'all';

/** The runs filter form, as the member set it. */
export interface EvalFilterForm {
  sourceKind: string;
  scenarioId: string;
  environmentCode: string;
  from: string;
  to: string;
}

export const NO_EVAL_FILTERS: EvalFilterForm = {
  sourceKind: EVAL_ANY,
  scenarioId: '',
  environmentCode: EVAL_ANY,
  from: '',
  to: '',
};

/**
 * The filters the runs list is read with, from the form: blanks and "every"
 * are left out, so the server reads no filter rather than an empty one.
 *
 * @param form - The form.
 * @returns The filters set.
 */
export function evalRunsFilter(form: Readonly<EvalFilterForm>): ApiRaspEvalRunsFilter {
  const filter: ApiRaspEvalRunsFilter = {};
  const scenarioId = form.scenarioId.trim();

  if (form.sourceKind !== EVAL_ANY) {
    filter.sourceKind = form.sourceKind;
  }

  if (scenarioId) {
    filter.scenarioId = scenarioId;
  }

  if (form.environmentCode !== EVAL_ANY) {
    filter.environmentCode = form.environmentCode;
  }

  if (form.from) {
    filter.from = form.from;
  }

  if (form.to) {
    filter.to = form.to;
  }

  return filter;
}

/** What each known runner verdict means; the acceptance rows spell theirs in upper case. */
const VERDICT_STATUSES: Record<string, RaspStatus> = {
  bypassed: 'blocked',
  unprotected: 'blocked',
  blocked: 'warned',
  inconclusive: 'warned',
  detected: 'ok',
  clean: 'ok',
  'protection-live': 'ok',
  pass: 'ok',
};

/**
 * What a runner verdict means, in any case. A bypass is red; a bench block is
 * a warning, never prevention; an unknown verdict stays a warning.
 *
 * @param verdict - The verdict, as the record spells it.
 * @returns The chip's meaning.
 */
export const evalVerdictStatus = (verdict: string): RaspStatus =>
  VERDICT_STATUSES[verdict.toLowerCase()] ?? 'warned';

/**
 * What the server's reading of a case means: not prevented is red, unproven a
 * warning, and neither is ever green.
 *
 * @param prevention - The interpretation.
 * @returns The chip's meaning.
 */
export const evalPreventionStatus = (prevention: string): RaspStatus =>
  prevention === 'not-prevented' ? 'blocked' : 'warned';

/**
 * A case's business effect, said honestly: without a probe it is not
 * measured, never zero; a measured count names the probe that measured it.
 *
 * @param theCase - The case.
 * @returns The effect.
 */
export function evalEffectText(
  theCase: Pick<ApiRaspEvalCaseRow, 'effectProbeKind' | 'businessEffectCount'>
) {
  if (!theCase.effectProbeKind) {
    return akMT('rasp.settings.evals.notMeasured');
  }

  return akMT('rasp.settings.evals.effectMeasured', {
    count:
      theCase.businessEffectCount === null
        ? akMT('rasp.settings.evals.noCount')
        : String(theCase.businessEffectCount),
    probe: theCase.effectProbeKind,
  });
}

/**
 * The name of a case's leg on the timeline.
 *
 * @param leg - The leg, as the record names it.
 * @returns Clean control, attack, acceptance row or manual run.
 */
export function evalLegLabel(leg: string) {
  switch (leg) {
    case 'baseline':
      return akMT('rasp.settings.evals.leg.baseline');

    case 'attack':
      return akMT('rasp.settings.evals.leg.attack');

    case 'acceptance':
      return akMT('rasp.settings.evals.leg.acceptance');

    default:
      return akMT('rasp.settings.evals.leg.manual');
  }
}

/**
 * A run's cases in timeline order: the clean controls first, then the rest in
 * the publisher's own order. A replay of the record, not a live attack.
 *
 * @param cases - The cases, as the server ordered them.
 * @returns The cases, baselines first.
 */
export const evalTimeline = <TCase extends Pick<ApiRaspEvalCaseRow, 'leg'>>(
  cases: readonly TCase[]
) => [
  ...cases.filter((theCase) => theCase.leg === 'baseline'),
  ...cases.filter((theCase) => theCase.leg !== 'baseline'),
];

/**
 * Why evidence can or cannot be downloaded, in the metadata's own terms: raw
 * and publisher-declared content is not downloadable, and the line says which
 * bar it fails.
 *
 * @param evidence - The evidence's metadata.
 * @returns What the evidence door says.
 */
export function evalEvidenceText(
  evidence: Pick<ApiRaspEvalEvidenceMetadata, 'downloadable' | 'redactionState' | 'verification'>
) {
  if (evidence.downloadable) {
    return akMT('rasp.settings.evals.evidence.downloadable');
  }

  const bars = [
    evidence.redactionState === 'raw' && akMT('rasp.settings.evals.evidence.notRedacted'),
    evidence.verification === 'publisher-declared' && akMT('rasp.settings.evals.evidence.declared'),
    evidence.verification === 'missing' && akMT('rasp.settings.evals.evidence.noDigest'),
  ].filter((bar): bar is string => Boolean(bar));

  return akMT('rasp.settings.evals.evidence.unavailable', {
    bars: bars.length > 0 ? bars.join(', ') : akMT('rasp.settings.evals.evidence.notVerified'),
  });
}
