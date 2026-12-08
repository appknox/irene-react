import { akMT } from '@irene/translations/intl';

import { makeFormatter } from './chart-model';
import { Field, Section, SelectField } from './customize-controls';
import { FIELD_CLASS } from './customize-styles';
import type { ChartSettings } from './chart-settings';
import type { TabProps } from './customize-series';

type NumberFormat = 'plain' | 'separated' | 'compact';

/** The format choice the separators and compact settings make together. */
const _formatOf = (settings: ChartSettings): NumberFormat => {
  if (settings.compact) {
    return 'compact';
  }

  return settings.separators ? 'separated' : 'plain';
};

const FORMAT_PATCH: Record<NumberFormat, Partial<ChartSettings>> = {
  plain: { separators: false, compact: false },
  separated: { separators: true, compact: false },
  compact: { separators: true, compact: true },
};

/**
 * The Numbers section: how values are written (the format, decimal places)
 * and adjusted (a prefix or suffix, and a multiplier, which reads as 1 when
 * emptied). Its summary is a number written the way the chart writes them.
 *
 * @param props.settings - The chart settings.
 * @param props.onPatch - Changes settings.
 */
export function NumbersSection({
  settings,
  onPatch,
}: Readonly<Pick<TabProps, 'settings' | 'onPatch'>>) {
  /* The format alone, so a multiplier does not change the sample. */
  const sample = makeFormatter({ ...settings, multiply: 1 }, false)(1234);

  return (
    <Section title={akMT('reportModule.view.tabNumbers')} summary={sample}>
      <SelectField
        label={akMT('reportModule.view.numberFormat')}
        value={_formatOf(settings)}
        options={[
          { value: 'separated', label: '1,234' },
          { value: 'plain', label: '1234' },
          { value: 'compact', label: '1.2K' },
        ]}
        onChange={(value) => onPatch(FORMAT_PATCH[value as NumberFormat])}
      />

      <SelectField
        label={akMT('reportModule.view.decimalPlaces')}
        value={settings.decimals}
        options={[
          { value: 'auto', label: akMT('reportModule.view.auto') },
          { value: '0', label: '0' },
          { value: '1', label: '1' },
          { value: '2', label: '2' },
          { value: '3', label: '3' },
        ]}
        onChange={(value) => onPatch({ decimals: value as ChartSettings['decimals'] })}
      />

      <Field label={akMT('reportModule.view.prefixAndSuffix')}>
        <div className="flex gap-2">
          <input
            value={settings.prefix}
            placeholder={akMT('reportModule.view.prefix')}
            aria-label={akMT('reportModule.view.prefix')}
            className={FIELD_CLASS}
            onChange={(event) => onPatch({ prefix: event.target.value })}
          />

          <input
            value={settings.suffix}
            placeholder={akMT('reportModule.view.suffix')}
            aria-label={akMT('reportModule.view.suffix')}
            className={FIELD_CLASS}
            onChange={(event) => onPatch({ suffix: event.target.value })}
          />
        </div>
      </Field>

      <Field label={akMT('reportModule.view.multiplyBy')}>
        <input
          type="number"
          value={settings.multiply}
          placeholder="1"
          aria-label={akMT('reportModule.view.multiplyBy')}
          className={FIELD_CLASS}
          onChange={(event) =>
            onPatch({ multiply: event.target.value === '' ? 1 : event.target.value })
          }
        />
      </Field>
    </Section>
  );
}
