import { akMT } from '@irene/translations/intl';
import { AkTypography } from '@irene/ui/ak-typography';
import AiBomUpload from '@irene/ui/svgs/ai-bom-upload.svg?react';

/** Stands in for the whole AI-BOM of a scan made before AI detection: the app has to be uploaded again. */
export function SbomAiBomNewFeature() {
  return (
    <div
      className="
        mt-5.25 flex min-h-125 flex-col items-center justify-center gap-2.75 rounded-xs border
        border-border bg-background
      "
    >
      <AiBomUpload aria-hidden />

      <div className="flex flex-col items-center gap-1.75">
        <AkTypography variant="h6" data-test-sbom-ai-bom-new-feature-title>
          {akMT('sbomModule.aiBomNewFeatureEmptyText.title')}
        </AkTypography>

        <AkTypography color="textSecondary" data-test-sbom-ai-bom-new-feature-description>
          {akMT('sbomModule.aiBomNewFeatureEmptyText.description')}
        </AkTypography>
      </div>
    </div>
  );
}
