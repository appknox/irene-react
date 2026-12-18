import type {
  ApiRaspAssistantAnswer,
  ApiRaspAssistantIntent,
  ApiRaspAssistantState,
} from './types';

const ASSISTANT_STATES: readonly unknown[] = [
  'ready',
  'empty',
  'stale',
  'suppressed',
  'unavailable',
] satisfies ApiRaspAssistantState[];

const ASSISTANT_INTENTS: readonly unknown[] = [
  'detection_trend',
  'threat_family_mix',
  'eval_evidence_mix',
] satisfies ApiRaspAssistantIntent[];

/** The most categories a chart may carry: two days of hours. */
const MAX_CHART_CATEGORIES = 48;

/** The longest headline the console will show. */
const MAX_HEADLINE_LENGTH = 300;

/** Raised when the assistant answers a shape the console cannot trust. */
export class RaspAssistantContractError extends Error {
  readonly reason = 'assistant_contract_invalid';

  constructor() {
    super('Assistant response is invalid');
    this.name = 'RaspAssistantContractError';
  }
}

/**
 * Whether the answer's header fields hold the values the contract allows.
 *
 * @param answer - The answer, not yet trusted.
 * @returns Whether its state, intent, headline, version and sources are well formed.
 */
function _hasValidHeader(answer: Partial<ApiRaspAssistantAnswer>) {
  const expectedTable =
    answer.intent === 'eval_evidence_mix' ? 'assistant_eval_daily' : 'assistant_prod_hourly';

  return (
    ASSISTANT_STATES.includes(answer.state) &&
    ASSISTANT_INTENTS.includes(answer.intent) &&
    typeof answer.headline === 'string' &&
    answer.headline.length <= MAX_HEADLINE_LENGTH &&
    Number.isInteger(answer.metricVersion) &&
    Array.isArray(answer.sources) &&
    answer.sources.length === 1 &&
    answer.sources[0]?.table === expectedTable &&
    (answer.state !== 'ready' || Boolean(answer.sources[0]?.completeThrough))
  );
}

/**
 * Whether the chart has the shape its intent calls for, and one value per category.
 *
 * @param answer - An answer whose header and lists are already checked.
 * @param chart - Its chart.
 * @returns Whether the chart is well formed.
 */
function _hasValidChart(
  answer: ApiRaspAssistantAnswer,
  chart: NonNullable<ApiRaspAssistantAnswer['chart']>
) {
  const seriesCount = answer.intent === 'detection_trend' ? 2 : 1;

  return (
    (chart.kind === 'line' || chart.kind === 'bar') &&
    Array.isArray(chart.categories) &&
    chart.categories.length <= MAX_CHART_CATEGORIES &&
    Array.isArray(chart.series) &&
    chart.series.length === seriesCount &&
    answer.tableRows.length === chart.categories.length &&
    chart.series.every(
      (series) => Array.isArray(series.values) && series.values.length === chart.categories.length
    )
  );
}

/**
 * Whether the table repeats the chart exactly, and the total fact sums the table.
 *
 * @param answer - An answer whose chart is already checked.
 * @param chart - Its chart.
 * @returns Whether the three agree.
 */
function _agreesWithChart(
  answer: ApiRaspAssistantAnswer,
  chart: NonNullable<ApiRaspAssistantAnswer['chart']>
) {
  const rowsAgree = answer.tableRows.every(
    (row, index) =>
      row.label === chart.categories[index] &&
      row.value === chart.series[0].values[index]?.value &&
      (answer.intent !== 'detection_trend' || row.prior === chart.series[1]?.values[index]?.value)
  );

  const total = answer.tableRows.reduce((sum, row) => sum + (row.value ?? 0), 0);

  const totalFactId =
    answer.intent === 'eval_evidence_mix' ? 'importedCases' : 'acceptedDetections';

  const totalFact = answer.facts.find((fact) => fact.id === totalFactId);

  return rowsAgree && totalFact?.value === total;
}

/**
 * Whether a value is an assistant answer the console can show as it is.
 *
 * The console checks again what the backend already checked: an answer whose
 * chart, table and total disagree is refused rather than shown, since a figure
 * the console cannot reconcile is one it cannot stand behind.
 *
 * @param value - The response body.
 * @returns Whether it is a well-formed, self-consistent answer.
 */
export function isAssistantAnswer(value: unknown): value is ApiRaspAssistantAnswer {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const answer = value as Partial<ApiRaspAssistantAnswer>;

  if (!_hasValidHeader(answer) || !Array.isArray(answer.tableRows)) {
    return false;
  }

  const facts = Array.isArray(answer.facts) ? answer.facts : null;

  const factsAreWellFormed = facts?.every(
    (fact) =>
      Boolean(fact) &&
      typeof fact.id === 'string' &&
      (fact.value === null || typeof fact.value === 'number')
  );

  if (!factsAreWellFormed) {
    return false;
  }

  const checked = answer as ApiRaspAssistantAnswer;

  if (!checked.chart) {
    return checked.tableRows.length === 0;
  }

  return _hasValidChart(checked, checked.chart) && _agreesWithChart(checked, checked.chart);
}
