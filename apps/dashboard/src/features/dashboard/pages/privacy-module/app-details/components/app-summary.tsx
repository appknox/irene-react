import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkDivider } from '@irene/ui/ak-divider';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { AkPlatformIcon } from '@irene/ui/ak-platform-icon';
import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import { AkTypography } from '@irene/ui/ak-typography';
import AppstoreLogo from '@irene/ui/svgs/appstore-logo.svg?react';
import PlaystoreLogo from '@irene/ui/svgs/playstore-logo.svg?react';
import type { ApiFile } from '@irene/api/services/file';
import type { ApiProject } from '@irene/api/services/project';

import { submissionOptions } from '@/queries/submission';

interface AppSummaryProps {
  file?: ApiFile;
  project?: ApiProject;
  isPending: boolean;
  report: { isShown: boolean; isHeld: boolean; isUnknown: boolean; onOpen: () => void };
}

/**
 * Which app these findings are about.
 *
 * The version and version code are folded away: they settle which build was
 * scanned, which matters only when a reader is checking that, so the row the
 * reader always needs — the file's id — stays on one line.
 *
 * @param props.file - The build that was scanned.
 * @param props.project - The app it is a build of.
 * @param props.isPending - Whether the build and the app are still being read.
 * @param props.report - Whether the report can be opened, and what holds it back.
 */
export function AppSummary({ file, project, isPending, report }: Readonly<AppSummaryProps>) {
  const [isExpanded, setIsExpanded] = useState(false);
  const { data: submission } = useQuery(submissionOptions(file?.submission));
  const isIos = project?.platform === ENUMS.PLATFORM.IOS;

  return (
    <section className="w-full border border-border bg-background" data-test-privacy-app-summary>
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 shadow-3">
        {isPending ? (
          <div className="flex items-center gap-2.5">
            <AkSkeleton variant="rounded" className="size-10" />

            <div className="flex flex-col gap-1">
              <AkSkeleton variant="rectangular" className="h-4 w-45" />

              <AkSkeleton variant="rectangular" className="h-4 w-28.75" />
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2.5">
            <div
              className={`
                flex size-10 shrink-0 items-center justify-center rounded-xs border border-divider
                p-1.75
              `}
              data-test-privacy-app-summary-icon
            >
              <img
                src={file?.icon_url}
                alt=""
                loading="lazy"
                className="max-h-full max-w-full object-contain"
              />
            </div>

            <div className="flex flex-col gap-1">
              <AkTypography variant="subtitle1" data-test-privacy-app-summary-name>
                {file?.name}
              </AkTypography>

              <AkTypography color="textSecondary" data-test-privacy-app-summary-package-name>
                {project?.package_name}
              </AkTypography>
            </div>
          </div>
        )}

        {report.isShown &&
          (report.isUnknown ? (
            <AkSkeleton
              variant="rounded"
              className="h-9 w-31.25"
              data-test-privacy-app-summary-report-skeleton
            />
          ) : (
            <AkTooltip
              title={akMT('privacyModule.reportDisabledInProgress')}
              disabled={!report.isHeld}
              side="bottom"
              arrow
              className="max-w-65"
            >
              <AkButton
                disabled={report.isHeld}
                onClick={report.onOpen}
                leftIcon={<AkIcon name="material-symbols:description-outline" />}
                data-test-privacy-app-summary-report-button
              >
                {akMT('viewReport')}
              </AkButton>
            </AkTooltip>
          ))}
      </div>

      <AkDivider color="dark" />

      <div className="px-3.5">
        <div className="flex items-center justify-between py-2.5">
          {isPending ? (
            <AkSkeleton variant="rectangular" className="my-2 h-4 w-28.75" />
          ) : (
            <div className="flex items-center gap-1">
              <AkIconButton
                size="small"
                onClick={() => setIsExpanded(!isExpanded)}
                aria-label={String(isExpanded ? akMT('showLess') : akMT('showMore'))}
                aria-expanded={isExpanded}
                data-test-privacy-app-summary-expand
              >
                <AkIcon
                  name={
                    isExpanded
                      ? 'material-symbols:arrow-drop-up'
                      : 'material-symbols:arrow-drop-down'
                  }
                />
              </AkIconButton>

              <AkTypography variant="subtitle1">{akMT('fileID')} -</AkTypography>

              <a
                href={`/dashboard/file/${file?.id}`}
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-primary"
                data-test-privacy-app-summary-file-id
              >
                <AkTypography variant="subtitle1" color="inherit" tag="span">
                  {file?.id}
                </AkTypography>
              </a>
            </div>
          )}

          <div className="flex items-center gap-2">
            {isPending ? (
              <AkSkeleton variant="rectangular" className="h-4 w-6.25" />
            ) : (
              project && <AkPlatformIcon platform={project.platform} />
            )}

            {submission?.url && (
              <AkTooltip
                title={isIos ? akMT('openInAppstore') : akMT('openInPlaystore')}
                side="top"
                arrow
              >
                <a
                  href={submission.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex"
                  data-test-privacy-app-summary-store-link
                >
                  {isIos ? <AppstoreLogo /> : <PlaystoreLogo />}
                </a>
              </AkTooltip>
            )}

            {!isPending && file?.is_active === false && (
              <AkTooltip title={akMT('fileInactive')} side="bottom" color="dark" arrow>
                <span className="inline-flex" data-test-privacy-app-summary-inactive>
                  <AkIcon name="material-symbols:warning" className="text-warning-strong" />
                </span>
              </AkTooltip>
            )}
          </div>
        </div>

        {isExpanded && (
          <div data-test-privacy-app-summary-details>
            <AkDivider />

            <SummaryRow label={akMT('version')} value={file?.version} />

            <AkDivider />

            <SummaryRow label={akMT('versionCode')} value={file?.version_code} />
          </div>
        )}
      </div>
    </section>
  );
}

/**
 * One fact about the build, with its name beside it.
 *
 * @param props.label - What the fact is.
 * @param props.value - The fact.
 */
function SummaryRow({ label, value }: Readonly<{ label: string; value?: string }>) {
  return (
    <div className="flex items-center py-2.5" data-test-privacy-app-summary-row>
      <AkTypography color="textSecondary" className="w-40 first-letter:uppercase">
        {label}
      </AkTypography>

      <AkTypography variant="h6" data-test-privacy-app-summary-row-value>
        {value}
      </AkTypography>
    </div>
  );
}
