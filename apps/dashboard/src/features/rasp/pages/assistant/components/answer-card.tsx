import { akMT } from '@irene/translations/intl';
import { AkChip } from '@irene/ui/ak-chip';
import { AkTable } from '@irene/ui/ak-table';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiRaspAssistantAnswer, ApiRaspAssistantIntent } from '@irene/api/services/rasp';

import { RaspStatusChip, type RaspStatus } from '@/features/rasp/components/rasp-status-chip';
import { formatRaspCount } from '@/features/rasp/utils/format';

import { RaspAssistantAnswerChart } from './answer-chart';

type AnswerRow = ApiRaspAssistantAnswer['tableRows'][number];

/** What each answer state means: ready is complete, empty is nothing to count, the rest are partial. */
const STATE_STATUS: Record<ApiRaspAssistantAnswer['state'], RaspStatus> = {
  ready: 'ok',
  empty: 'off',
  stale: 'warned',
  suppressed: 'warned',
  unavailable: 'warned',
};

/**
 * States a value the answer may not have measured: null is unknown, never 0.
 *
 * @param value - The value.
 * @returns The count, or the word for unknown.
 */
const valueText = (value: number | null | undefined) =>
  value === null || value === undefined
    ? akMT('rasp.assistant.answer.unknown')
    : formatRaspCount(value);

/**
 * What the table's first column is called for a question.
 *
 * @param intent - The question.
 * @returns The column's header.
 */
function labelHeader(intent: ApiRaspAssistantIntent) {
  if (intent === 'detection_trend') {
    return akMT('rasp.assistant.answer.columns.hour');
  }

  return intent === 'eval_evidence_mix'
    ? akMT('rasp.assistant.answer.columns.evidence')
    : akMT('rasp.assistant.answer.columns.family');
}

const answerColumn = createAkTableColumns<AnswerRow>();

/**
 * Builds the exact-values table's columns: the label, the count and, for a
 * trend, the previous 24 hours.
 *
 * @param intent - The question.
 * @returns The columns.
 */
const answerColumns = (intent: ApiRaspAssistantIntent) =>
  answerColumn.columns([
    answerColumn.accessor('label', {
      header: () => labelHeader(intent),
      cell: ({ getValue }) => <span className="break-all">{getValue()}</span>,
    }),

    answerColumn.accessor('value', {
      header: () => akMT('rasp.assistant.answer.columns.count'),
      meta: { align: 'right' },
      cell: ({ getValue }) => valueText(getValue()),
    }),

    ...(intent === 'detection_trend'
      ? [
          answerColumn.accessor('prior', {
            header: () => akMT('rasp.assistant.answer.columns.prior'),
            meta: { align: 'right' },
            cell: ({ getValue }) => valueText(getValue()),
          }),
        ]
      : []),
  ]);

/**
 * The chart of an answer and the table that states its values exactly.
 *
 * @param props.answer - An answer whose chart has categories.
 * @param props.chart - Its chart.
 */
function AnswerFigures({
  answer,
  chart,
}: Readonly<{
  answer: ApiRaspAssistantAnswer;
  chart: NonNullable<ApiRaspAssistantAnswer['chart']>;
}>) {
  return (
    <div className="flex flex-col gap-3">
      <AkTypography tag="h4" variant="subtitle2">
        {chart.title}
      </AkTypography>

      <RaspAssistantAnswerChart chart={chart} />

      <div className="max-h-70 overflow-auto rounded-lg border border-border">
        <AkTable
          columns={answerColumns(answer.intent)}
          data={answer.tableRows}
          caption={akMT('rasp.assistant.answer.exactValues', { title: chart.title })}
          getRowId={(row) => row.label}
        />
      </div>
    </div>
  );
}

/**
 * What to bear in mind reading an answer, as the server states it.
 *
 * @param props.limitations - The sentences.
 */
function AnswerLimitations({ limitations }: Readonly<{ limitations: string[] }>) {
  return (
    <div className="flex flex-col gap-1">
      <AkTypography variant="body2" fontWeight="medium">
        {akMT('rasp.assistant.answer.limitations')}
      </AkTypography>

      <ul className="list-disc pl-4.5">
        {limitations.map((limitation) => (
          <AkTypography key={limitation} tag="li" variant="body2" color="textSecondary">
            {limitation}
          </AkTypography>
        ))}
      </ul>
    </div>
  );
}

/**
 * Where an answer was computed from: the aggregate table, the metric's version,
 * how far the table is complete, and when the answer was refreshed.
 *
 * @param props.answer - The answer.
 */
function AnswerSource({ answer }: Readonly<{ answer: ApiRaspAssistantAnswer }>) {
  const notAvailable = akMT('rasp.assistant.answer.notAvailable');

  return (
    <div
      className="flex flex-wrap items-baseline gap-x-4 gap-y-1 border-t border-border pt-3"
      data-test-rasp-assistant-source
    >
      <AkTypography tag="span" variant="body2" fontWeight="medium">
        {akMT('rasp.assistant.answer.source')}
      </AkTypography>

      {answer.sources.map((source) => (
        <AkTypography key={source.id} tag="span" variant="body2" color="textSecondary" breakWord>
          {akMT('rasp.assistant.answer.sourceLine', {
            table: source.table,
            version: answer.metricVersion,
            through: source.completeThrough ?? notAvailable,
          })}
        </AkTypography>
      ))}

      <AkTypography tag="span" variant="body2" color="textSecondary">
        {akMT('rasp.assistant.answer.refreshed', { asOf: answer.asOf ?? notAvailable })}
      </AkTypography>
    </div>
  );
}

/**
 * One aggregate answer: its state and headline, the window it covers, its key
 * facts, a chart with the exact values beside it, what to bear in mind reading
 * it, and the source it was computed from with how fresh that is.
 *
 * The answer is computed from stored aggregates, not written by a model, so it
 * is drawn as any other panel and carries no AI colour.
 *
 * @param props.answer - The answer, already checked for consistency by `RaspService`.
 */
export function RaspAssistantAnswerCard({ answer }: Readonly<{ answer: ApiRaspAssistantAnswer }>) {
  const chart = answer.chart;

  return (
    <section
      aria-label={akMT('rasp.assistant.answer.label')}
      className="flex flex-col gap-4 rounded-lg border border-border bg-background p-4"
      data-test-rasp-assistant-answer
    >
      <div className="flex flex-col items-start gap-2">
        <RaspStatusChip status={STATE_STATUS[answer.state]} label={answer.state} />

        <AkTypography tag="h3" variant="subtitle1" breakWord>
          {answer.headline}
        </AkTypography>

        {answer.explanation && <AkTypography variant="body2">{answer.explanation}</AkTypography>}

        {answer.window && (
          <AkTypography variant="body2" color="textSecondary" breakWord>
            {akMT('rasp.assistant.answer.window', {
              from: answer.window.from,
              to: answer.window.to,
            })}
          </AkTypography>
        )}
      </div>

      {answer.facts.length > 0 && (
        <div className="flex flex-wrap gap-2" data-test-rasp-assistant-facts>
          {answer.facts.map((fact) => (
            <AkChip
              key={fact.id}
              variant="semi-filled"
              label={`${valueText(fact.value)} ${fact.unit}`}
              data-test-rasp-assistant-fact={fact.id}
            />
          ))}
        </div>
      )}

      {chart && chart.categories.length > 0 && <AnswerFigures answer={answer} chart={chart} />}

      {answer.state === 'empty' && (
        <AkTypography variant="body2">{akMT('rasp.assistant.answer.empty')}</AkTypography>
      )}

      {answer.state === 'suppressed' && (
        <AkTypography variant="body2">{akMT('rasp.assistant.answer.suppressed')}</AkTypography>
      )}

      {answer.limitations.length > 0 && <AnswerLimitations limitations={answer.limitations} />}

      <AnswerSource answer={answer} />
    </section>
  );
}
