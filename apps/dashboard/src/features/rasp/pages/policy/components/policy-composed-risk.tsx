import { akMT } from '@irene/translations/intl';
import { AkAlert, AkAlertDescription } from '@irene/ui/ak-alert';
import { AkTable } from '@irene/ui/ak-table';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiRaspRiskComposition } from '@irene/api/services/rasp';

import { RaspKeyValues } from '@/features/rasp/components/rasp-key-values';
import { RaspPanel, RaspPanelBody } from '@/features/rasp/components/rasp-panel';
import { RaspTag } from '@/features/rasp/components/rasp-status-chip';

import { RASP_RISK_BANDS, raspBandAction, type RaspComposedRisk } from '../utils';

/** One band of the composed risk, with the action it escalates to. */
interface BandRow {
  band: (typeof RASP_RISK_BANDS)[number]['band'];
  action: string;
}

const bandColumn = createAkTableColumns<BandRow>();

const BAND_COLUMNS = bandColumn.columns([
  bandColumn.accessor('band', {
    header: () => akMT('rasp.policy.risk.columns.band'),
    meta: { width: '16%' },
    cell: ({ getValue }) => (
      <AkTypography tag="span" variant="body2" className="font-mono">
        {getValue()}
      </AkTypography>
    ),
  }),

  bandColumn.accessor('action', {
    header: () => akMT('rasp.policy.risk.columns.action'),
    meta: { width: '24%' },
  }),

  bandColumn.display({
    id: 'law',
    header: () => akMT('rasp.policy.risk.columns.firesWhen'),
    meta: { width: '60%' },
    cell: ({ row }) => akMT(`rasp.policy.risk.bands.${row.original.band}`),
  }),
]);

/**
 * A list of names as tags, or a line saying there are none.
 *
 * @param props.values - The names.
 * @param props.none - What to say when there are none.
 */
function TagList({ values, none }: Readonly<{ values: string[] | undefined; none: string }>) {
  if (!values?.length) {
    return (
      <AkTypography tag="span" variant="body2" color="textSecondary">
        {none}
      </AkTypography>
    );
  }

  return (
    <span className="flex flex-wrap gap-2">
      {values.map((value) => (
        <RaspTag key={value} label={value} mono />
      ))}
    </span>
  );
}

/**
 * The formula one composed-risk section carries: its families, freshness
 * window, attacked-only families, signed high-risk threats and bands.
 *
 * @param props.section - The section.
 */
function ComposedRiskSection({ section }: Readonly<{ section: ApiRaspRiskComposition }>) {
  const bands = RASP_RISK_BANDS.map(({ band, member }) => ({
    band,
    action: raspBandAction(section, member) ?? akMT('rasp.policy.risk.rulesOwnAction'),
  }));

  return (
    <>
      <RaspPanelBody>
        <RaspKeyValues
          rows={[
            {
              id: 'families',
              label: akMT('rasp.policy.risk.families'),
              value: (
                <TagList
                  none={akMT('rasp.common.none')}
                  values={Object.entries(section.families).map(([name, family]) =>
                    akMT('rasp.policy.risk.family', {
                      name,
                      weight: family.weight,
                      cap: family.cap,
                    })
                  )}
                />
              ),
            },
            {
              id: 'freshness',
              label: akMT('rasp.policy.risk.freshness'),
              value: akMT('rasp.policy.risk.freshnessValue', { millis: section.freshnessMillis }),
            },
            {
              id: 'attacked-only',
              label: akMT('rasp.policy.risk.attackedOnly'),
              value: (
                <TagList values={section.attackedOnly} none={akMT('rasp.policy.risk.noRestrict')} />
              ),
            },
            {
              id: 'high-risk',
              label: akMT('rasp.policy.risk.highRisk'),
              value: <TagList values={section.highRisk} none={akMT('rasp.policy.risk.noBlock')} />,
            },
          ]}
        />

        <AkTypography variant="body2" color="textSecondary">
          {akMT('rasp.policy.risk.bandsNote')}
        </AkTypography>
      </RaspPanelBody>

      <AkTable
        columns={BAND_COLUMNS}
        data={bands}
        caption={akMT('rasp.policy.risk.bandsCaption')}
        getRowId={(row) => row.band}
      />
    </>
  );
}

/** Props for `RaspPolicyComposedRisk`. */
interface RaspPolicyComposedRiskProps {
  composition: RaspComposedRisk;
  scopeLabels: Record<string, string>;
}

/**
 * What the last preview said before its approval was opened: how the policy's
 * own parse labels the exceptions' scopes, and the exact composed-risk formula
 * the device will evaluate. Nothing shows until a preview carried either.
 *
 * @param props.composition - The composed-risk section of the last preview.
 * @param props.scopeLabels - The exception scope labels of the last preview, by exception.
 */
export function RaspPolicyComposedRisk({
  composition,
  scopeLabels,
}: Readonly<RaspPolicyComposedRiskProps>) {
  const scopes = Object.entries(scopeLabels);

  if (composition.kind === 'none' && scopes.length === 0) {
    return null;
  }

  return (
    <RaspPanel title={akMT('rasp.policy.risk.title')} note={akMT('rasp.policy.risk.note')}>
      {scopes.length > 0 && (
        <RaspPanelBody>
          <AkAlert variant="default" role="status" data-test-rasp-policy-scopes>
            <AkAlertDescription>
              <span className="flex flex-col gap-2">
                <span>{akMT('rasp.policy.risk.scopes')}</span>

                <TagList
                  none={akMT('rasp.common.none')}
                  values={scopes.map(([id, label]) => `${id}: ${label}`)}
                />
              </span>
            </AkAlertDescription>
          </AkAlert>
        </RaspPanelBody>
      )}

      {composition.kind === 'unreadable' && (
        <RaspPanelBody>
          <AkAlert variant="error" data-test-rasp-policy-risk-unreadable>
            <AkAlertDescription>{akMT('rasp.policy.risk.unreadable')}</AkAlertDescription>
          </AkAlert>
        </RaspPanelBody>
      )}

      {composition.kind === 'section' && <ComposedRiskSection section={composition.section} />}
    </RaspPanel>
  );
}
