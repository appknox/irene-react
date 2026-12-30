import { AkMessageTranslate } from '@irene/translations/ak-message-translate';
import { akMT, getIntl } from '@irene/translations/intl';
import { AkChip } from '@irene/ui/ak-chip';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import { cn } from '@irene/ui/cn';
import type { SbomComponent, SbomInventoryComponent } from '@irene/api/services/sbom';

import { componentStatusChip, isComponentOutdated } from '@/relations/sbom';

const STATUS_LABEL_KEY = {
  unknown: 'chipStatus.unknown',
  vulnerable: 'chipStatus.vulnerable',
  secure: 'chipStatus.secure',
} as const;

/** The tooltip's words as one line, for an icon that has no text of its own: the `<br/>` becomes a space. */
const STALE_VERSION_LABEL = () =>
  getIntl().formatMessage({ id: 'sbomModule.staleVersionDataTooltip' }, { br: () => ' ' });

/** The colour of each status; a vulnerable component reads in the primary colour, as irene's does. */
const STATUS_COLOR = { unknown: 'default', vulnerable: 'primary', secure: 'success' } as const;

/**
 * What a scan's component or an inventory row stands at: its status, an
 * outdated chip when a newer version exists, and an icon when the server holds
 * newer vulnerability or version data than the scan.
 *
 * Only a scan's component carries the stale flags; an inventory row never
 * shows those icons.
 *
 * @param props.component - A scan's component or an inventory row.
 * @param props.className - Classes for the line of chips, such as whether it wraps.
 */
export function SbomComponentStatus({
  component,
  className,
}: Readonly<{ component: SbomComponent | SbomInventoryComponent; className?: string }>) {
  const status = componentStatusChip(component);

  const statusLabel = akMT(STATUS_LABEL_KEY[status]);

  const isOutdated = isComponentOutdated(component);
  const isStaleVulnData = 'isStaleVulnData' in component && component.isStaleVulnData;
  const isStaleVersionData = 'isStaleVersionData' in component && component.isStaleVersionData;

  return (
    <div className={cn('flex items-center gap-1.75', className)}>
      <AkChip
        variant="semi-filled"
        size="small"
        color={STATUS_COLOR[status]}
        label={statusLabel}
        data-color={STATUS_COLOR[status]}
        data-test-sbom-component-status={statusLabel}
      />

      {isOutdated && (
        <AkChip
          variant="semi-filled"
          size="small"
          color="default"
          label={akMT('chipStatus.outdated')}
          data-color="default"
          data-test-sbom-component-status={akMT('chipStatus.outdated')}
        />
      )}

      {isStaleVulnData && (
        <AkTooltip title={akMT('sbomModule.staleVulnDataTooltip')} arrow side="bottom">
          <button
            type="button"
            aria-label={akMT('sbomModule.staleVulnDataTooltip')}
            className="
              inline-flex shrink-0 items-center justify-center rounded-full bg-info-surface p-0.75
            "
            data-test-sbom-component-stale-vuln-icon
          >
            <AkIcon name="material-symbols:shield-question" className="size-4 text-info" />
          </button>
        </AkTooltip>
      )}

      {/* Shown only when no outdated chip already says a newer version exists. */}
      {isStaleVersionData && !isOutdated && (
        <AkTooltip
          title={<AkMessageTranslate id="sbomModule.staleVersionDataTooltip" />}
          arrow
          side="bottom"
        >
          <button
            type="button"
            aria-label={STALE_VERSION_LABEL()}
            className="
              inline-flex shrink-0 items-center justify-center rounded-full bg-info-surface p-0.75
            "
            data-test-sbom-component-stale-version-icon
          >
            <AkIcon name="material-symbols:clock-arrow-up" className="size-4 text-info" />
          </button>
        </AkTooltip>
      )}
    </div>
  );
}
