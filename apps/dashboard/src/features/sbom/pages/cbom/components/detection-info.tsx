import { akMT } from '@irene/translations/intl';
import { AkAccordion } from '@irene/ui/ak-accordion';
import { AkTypography } from '@irene/ui/ak-typography';
import { hasScanLimits } from '@/features/sbom/pages/cbom/scan-limits';
import type { ApiCryptoAssetSummary } from '@irene/api/services/sbom';

interface DetectionInfoProps {
  summary: Pick<ApiCryptoAssetSummary, 'tools' | 'notes' | 'unresolved_count'>;
}

/**
 * What the scan ran, and what it could not tell.
 *
 * Shut until asked for. It is drawn for a scan that failed too, where what it ran and could
 * not look at may be all there is to go on. A scan that said nothing about itself has none.
 *
 * @param props.summary - What the scan reported about itself.
 */
export function DetectionInfo({ summary }: Readonly<DetectionInfoProps>) {
  const { tools, notes, unresolved_count } = summary;
  const hasLimits = hasScanLimits(summary);

  if (tools.length === 0 && !hasLimits) {
    return null;
  }

  return (
    <AkAccordion
      summaryText={akMT('sbomModule.cbom.detection.title')}
      headingLevel={2}
      summaryClassName="bg-background px-4.25"
      data-test-cbom-detection
    >
      <div className="flex flex-col gap-4 border border-t-0 border-border bg-background px-4.25 py-3.5">
        {tools.length > 0 && (
          <section className="flex flex-col gap-1.5">
            <AkTypography tag="h3" variant="h6">
              {akMT('sbomModule.cbom.detection.tools')}
            </AkTypography>

            <ul className="flex flex-col gap-1.5">
              {tools.map((tool) => (
                <li key={`${tool.name} ${tool.version}`} data-test-cbom-tool>
                  <AkTypography tag="span" fontWeight="medium" breakWord>
                    {`${tool.name} ${tool.version}`}
                  </AkTypography>

                  <AkTypography tag="span" color="textSecondary" breakWord>
                    {` · ${tool.purpose}`}
                  </AkTypography>
                </li>
              ))}
            </ul>
          </section>
        )}

        {hasLimits && (
          <section className="flex flex-col gap-1.5">
            <AkTypography tag="h3" variant="h6">
              {akMT('sbomModule.cbom.detection.limits')}
            </AkTypography>

            <ul className="flex list-disc flex-col gap-1.5 pl-4.25">
              {notes.map((note) => (
                <li key={note}>
                  <AkTypography tag="span" breakWord>
                    {note}
                  </AkTypography>
                </li>
              ))}

              {unresolved_count > 0 && (
                <li>
                  <AkTypography tag="span">
                    {akMT('sbomModule.cbom.detection.unresolved', { count: unresolved_count })}
                  </AkTypography>
                </li>
              )}
            </ul>
          </section>
        )}
      </div>
    </AkAccordion>
  );
}
