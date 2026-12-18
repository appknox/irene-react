import { useMemo } from 'react';

import {
  AkSelect,
  AkSelectContent,
  AkSelectItem,
  AkSelectTrigger,
  AkSelectValue,
} from '@irene/ui/ak-select';

import { akMT } from '@irene/translations/intl';
import { AkAccordion } from '@irene/ui/ak-accordion';
import { AkCheckbox } from '@irene/ui/ak-checkbox';
import { AkTable } from '@irene/ui/ak-table';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiRaspPolicyAction, ApiRaspThreatRow } from '@irene/api/services/rasp';

import { RaspSeverityChip, RaspStatusChip } from '@/features/rasp/components/rasp-status-chip';

import {
  RASP_DEFAULT_DRAFT,
  RASP_POLICY_ACTIONS,
  RASP_REACTION_STATUS,
  RASP_SCREEN_SCOPES,
  raspCategoryName,
  raspLiveAction,
  raspReactionCounts,
  type RaspPolicyDraft,
} from '../utils';

/** The message key choice that sends none. */
const NO_MESSAGE = 'none';

/** The reactions in the order a category row counts them: strongest first. */
const COUNTED_ACTIONS: ApiRaspPolicyAction[] = ['TERMINATE', 'RESTRICT', 'WARN', 'LOG'];

/** One threat, with what the live policy does and what the draft would. */
interface ThreatRuleRow extends ApiRaspThreatRow {
  live: ApiRaspPolicyAction;
  draft: RaspPolicyDraft;
}

/** What a rule's controls need to edit the draft. */
interface RuleControls {
  canEdit: boolean;
  messageKeys: string[];
  onDraft: (threatId: string, patch: Partial<RaspPolicyDraft>) => void;
}

/**
 * One of the rule's select boxes, named for the threat it edits.
 *
 * @param props.label - Its accessible name.
 * @param props.value - The value chosen.
 * @param props.options - The values and what each reads.
 * @param props.disabled - Whether it can be changed.
 * @param props.onChange - Called with the value chosen.
 */
function RuleSelect({
  label,
  value,
  options,
  disabled,
  onChange,
}: Readonly<{
  label: string;
  value: string;
  options: { value: string; label: string }[];
  disabled: boolean;
  onChange: (value: string) => void;
}>) {
  return (
    <AkSelect value={value} onValueChange={onChange} disabled={disabled}>
      <AkSelectTrigger aria-label={label} className="h-8 w-full">
        <AkSelectValue />
      </AkSelectTrigger>

      <AkSelectContent position="popper">
        {options.map((option) => (
          <AkSelectItem key={option.value} value={option.value}>
            {option.label}
          </AkSelectItem>
        ))}
      </AkSelectContent>
    </AkSelect>
  );
}

const ruleColumn = createAkTableColumns<ThreatRuleRow>();

/**
 * The columns of a category's threats, bound to the draft's controls.
 *
 * @param controls - Whether the draft can be edited, the keys a rule may name, and the editor.
 * @returns The columns.
 */
const ruleColumns = ({ canEdit, messageKeys, onDraft }: RuleControls) =>
  ruleColumn.columns([
    ruleColumn.accessor('id', {
      header: () => akMT('rasp.policy.columns.threat'),
      meta: { width: '30%' },
      cell: ({ row }) => (
        <div className="flex min-w-0 flex-col gap-0.5">
          <AkTypography tag="span" variant="body2" fontWeight="medium" className="font-mono">
            {row.original.id}
          </AkTypography>

          <AkTypography tag="span" variant="body2" color="textSecondary" breakWord>
            {row.original.description}
          </AkTypography>
        </div>
      ),
    }),

    ruleColumn.accessor('defaultSeverity', {
      header: () => akMT('rasp.policy.columns.severity'),
      meta: { width: '10%' },
      cell: ({ getValue }) => <RaspSeverityChip severity={getValue()} />,
    }),

    ruleColumn.accessor('live', {
      header: () => akMT('rasp.policy.columns.live'),
      meta: { width: '12%' },
      cell: ({ getValue }) => (
        <RaspStatusChip
          status={RASP_REACTION_STATUS[getValue()]}
          label={akMT(`rasp.policy.reactions.${getValue()}`)}
        />
      ),
    }),

    ruleColumn.display({
      id: 'action',
      header: () => akMT('rasp.policy.columns.draft'),
      meta: { width: '16%' },
      cell: ({ row }) => (
        <RuleSelect
          label={akMT('rasp.policy.reactionFor', { threat: row.original.id })}
          value={row.original.draft.action}
          disabled={!canEdit}
          options={RASP_POLICY_ACTIONS.map((action) => ({
            value: action,
            label: akMT(`rasp.policy.actions.${action}`),
          }))}
          onChange={(action) =>
            onDraft(row.original.id, {
              action: RASP_POLICY_ACTIONS.find((known) => known === action) ?? 'LOG',
            })
          }
        />
      ),
    }),

    ruleColumn.display({
      id: 'agreement',
      header: () => akMT('rasp.policy.columns.twoSources'),
      meta: { width: '12%' },
      cell: ({ row }) => (
        <label className="flex items-center gap-1">
          <AkCheckbox
            checked={row.original.draft.agreement}
            disabled={!canEdit}
            aria-label={akMT('rasp.policy.twoSourcesFor', { threat: row.original.id })}
            onCheckedChange={(checked) => onDraft(row.original.id, { agreement: checked === true })}
          />

          <AkTypography tag="span" variant="body2">
            {akMT('rasp.policy.required')}
          </AkTypography>
        </label>
      ),
    }),

    ruleColumn.display({
      id: 'scope',
      header: () => akMT('rasp.policy.columns.scope'),
      meta: { width: '20%' },
      cell: ({ row }) => (
        <div className="flex flex-col gap-1">
          <RuleSelect
            label={akMT('rasp.policy.scopeFor', { threat: row.original.id })}
            value={row.original.draft.scope}
            disabled={!canEdit}
            options={RASP_SCREEN_SCOPES.map((scope) => ({
              value: scope,
              label: akMT(`rasp.policy.scopes.${scope}`),
            }))}
            onChange={(scope) => onDraft(row.original.id, { scope })}
          />

          {row.original.draft.action !== 'LOG' && (
            <RuleSelect
              label={akMT('rasp.policy.messageKeyFor', { threat: row.original.id })}
              value={row.original.draft.messageKey || NO_MESSAGE}
              disabled={!canEdit}
              options={[
                { value: NO_MESSAGE, label: akMT('rasp.policy.noMessage') },
                ...messageKeys.map((key) => ({ value: key, label: key })),
              ]}
              onChange={(key) =>
                onDraft(row.original.id, { messageKey: key === NO_MESSAGE ? '' : key })
              }
            />
          )}
        </div>
      ),
    }),
  ]);

/** Props for `RaspPolicyCategory`. */
interface RaspPolicyCategoryProps extends RuleControls {
  category: string;
  threats: ApiRaspThreatRow[];
  document: Record<string, unknown> | null | undefined;
  drafts: Record<string, RaspPolicyDraft>;
  defaultExpanded: boolean;
}

/**
 * One category of the threat catalog, collapsed to a row that counts its
 * threats and how the live policy reacts to them; opened, it lists each threat
 * with its live reaction and the draft's controls.
 *
 * @param props.category - The category id.
 * @param props.threats - The category's threats that pass the filters.
 * @param props.document - The live policy's document; null when the app has none.
 * @param props.drafts - The draft, by threat id.
 * @param props.defaultExpanded - Whether it starts open.
 * @param props.canEdit - Whether the member may draft rules.
 * @param props.messageKeys - The keys of the app's message table a rule may name.
 * @param props.onDraft - Changes one threat's draft.
 */
export function RaspPolicyCategory({
  category,
  threats,
  document,
  drafts,
  defaultExpanded,
  ...controls
}: Readonly<RaspPolicyCategoryProps>) {
  const { canEdit, messageKeys, onDraft } = controls;

  const columns = useMemo(
    () => ruleColumns({ canEdit, messageKeys, onDraft }),
    [canEdit, messageKeys, onDraft]
  );

  const counts = raspReactionCounts(
    document,
    threats.map((threat) => threat.id)
  );

  const rows = threats.map((threat) => ({
    ...threat,
    live: raspLiveAction(document, threat.id),
    draft: drafts[threat.id] ?? RASP_DEFAULT_DRAFT,
  }));

  const name = raspCategoryName(category);

  return (
    <AkAccordion
      defaultExpanded={defaultExpanded}
      headingLevel={3}
      className="border-b border-border last:border-b-0"
      summaryClassName="border-0"
      data-test-rasp-policy-category={category}
      summaryText={
        <span className="flex flex-wrap items-center gap-3">
          <span>{name}</span>

          <AkTypography tag="span" variant="body2" color="textSecondary">
            {akMT('rasp.policy.threatCount', { count: threats.length })}
          </AkTypography>

          <span className="flex flex-wrap items-center gap-2">
            {COUNTED_ACTIONS.map((action) => (
              <RaspStatusChip
                key={action}
                status={RASP_REACTION_STATUS[action]}
                label={akMT('rasp.policy.reactionCount', {
                  reaction: akMT(`rasp.policy.reactions.${action}`),
                  count: counts[action],
                })}
              />
            ))}
          </span>
        </span>
      }
    >
      <AkTable
        columns={columns}
        data={rows}
        caption={akMT('rasp.policy.categoryCaption', { category: name })}
        getRowId={(threat) => threat.id}
      />
    </AkAccordion>
  );
}
