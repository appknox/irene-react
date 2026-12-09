import {
  AkSelect,
  AkSelectContent,
  AkSelectItem,
  AkSelectTrigger,
  AkSelectValue,
} from '@irene/ui/ak-select';

import { akMT } from '@irene/translations/intl';
import { AkTypography } from '@irene/ui/ak-typography';

import {
  APPKNOX_SOURCE_KEYS,
  availableColumnsFor,
  type ColumnChoice,
  type FieldMapping as Mapping,
} from '../mapping';

interface FieldMappingProps {
  columns: ColumnChoice[];
  mapping: Mapping;
  onChange: (sourceKey: string, column: string | undefined) => void;
}

/** What the notes under the heading say, in irene's order. */
const NOTES = [
  () => akMT('serviceNow.fieldMappingNote1'),
  () => akMT('serviceNow.fieldMappingNote2'),
  () => akMT('serviceNow.fieldMappingNote3'),
];

/**
 * Which ServiceNow column each Appknox field is written into.
 *
 * Every Appknox field is listed whether or not it is mapped, because an
 * unmapped one is a decision as much as a mapped one: the notes above say what
 * happens to the columns left out.
 *
 * @param props.columns - The columns the chosen table offers.
 * @param props.mapping - What has been mapped so far.
 * @param props.onChange - Called with the field and the column it is now written into.
 */
export function ServiceNowFieldMapping({
  columns,
  mapping,
  onChange,
}: Readonly<FieldMappingProps>) {
  return (
    <div className="flex flex-col gap-2.75">
      <AkTypography tag="h2" variant="h6">
        {akMT('serviceNow.columnMapping')}
      </AkTypography>

      <div className="flex flex-col gap-1">
        {NOTES.map((note) => (
          <AkTypography key={note()} color="textSecondary">
            {`• ${note()}`}
          </AkTypography>
        ))}
      </div>

      <div className="flex flex-col rounded-xs border border-border">
        <div
          className="
            grid grid-cols-[1fr_2fr] gap-3.5 border-border border-b bg-background-subtle px-3.5
            py-2.25
          "
        >
          <AkTypography color="textSecondary">{akMT('serviceNow.appknoxField')}</AkTypography>

          <AkTypography color="textSecondary">{akMT('serviceNow.snColumn')}</AkTypography>
        </div>

        {APPKNOX_SOURCE_KEYS.map((sourceKey) => (
          <div
            key={sourceKey}
            className="
              grid grid-cols-[1fr_2fr] items-center gap-3.5 border-border border-b px-3.5 py-2.25
              last:border-b-0
            "
            data-test-service-now-mapping-row
          >
            <AkTypography variant="body2">{sourceKey}</AkTypography>

            <div>
              <AkSelect
                value={mapping[sourceKey] ?? ''}
                onValueChange={(column) => onChange(sourceKey, column || undefined)}
              >
                <AkSelectTrigger
                  className="w-full bg-background"
                  data-test-service-now-mapping-column
                >
                  <AkSelectValue placeholder={akMT('serviceNow.selectSNColumn')} />
                </AkSelectTrigger>

                <AkSelectContent>
                  {availableColumnsFor(columns, mapping, sourceKey).map((column) => (
                    <AkSelectItem key={column.value} value={column.value}>
                      {column.label}
                    </AkSelectItem>
                  ))}
                </AkSelectContent>
              </AkSelect>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
