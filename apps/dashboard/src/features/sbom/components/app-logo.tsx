import { AkAppIcon } from '@irene/ui/ak-app-icon';
import type { ApiProjectLastFile } from '@irene/api/services/project';
import type { SbomProject } from '@irene/api/services/sbom';

/**
 * An app's icon: the SBOM project's own, else its latest file's, else the
 * app's last uploaded file's.
 *
 * Framed as irene's app logo is: a 40px bordered box with the image inset.
 * The platform irene falls back to when the SBOM project has none is the
 * caller's to resolve.
 *
 * The icon is decorative, as irene's is, since the name beside it says what
 * the app is.
 *
 * @param props.project - The SBOM project.
 * @param props.lastFile - The app's last uploaded file, the final fallback.
 */
export function SbomAppLogo({
  project,
  lastFile,
}: Readonly<{ project?: SbomProject; lastFile?: Pick<ApiProjectLastFile, 'icon_url'> | null }>) {
  const src = project?.iconUrl ?? project?.latestFileIconUrl ?? lastFile?.icon_url ?? '';

  return (
    <AkAppIcon
      src={src}
      alt=""
      className="box-border size-10 rounded-xs border border-border p-1.75"
      data-test-sbom-app-logo
    />
  );
}
