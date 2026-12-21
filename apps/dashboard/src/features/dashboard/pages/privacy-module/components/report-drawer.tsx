import { useQuery, useQueryClient } from '@tanstack/react-query';

import { akMT } from '@irene/translations/intl';
import { AkDivider } from '@irene/ui/ak-divider';
import { AkDrawer, AkDrawerBody, AkDrawerContent, AkDrawerHeader } from '@irene/ui/ak-drawer';
import { AkPlatformIcon } from '@irene/ui/ak-platform-icon';
import { AkTypography } from '@irene/ui/ak-typography';
import { useWebsocketSignal } from '@irene/websocket';

import { useOrganization } from '@/hooks/use-organization';
import { fileOptions } from '@/queries/file';
import { organizationAiFeaturesOptions } from '@/queries/organization';
import { filePrivacyReportOptions, piiRequestOptions, privacyKeys } from '@/queries/privacy';
import { projectOptions } from '@/queries/project';

import { PII_HOLDS_REPORT } from '../utils/report-helpers';
import { ReportItem } from './report-item';

interface ReportDrawerProps {
  fileId: number | null;
  projectId: number | null;
  showAppDetails?: boolean;
  onClose: () => void;
}

/**
 * The privacy report for one app, built and downloaded from here.
 *
 * Opened from a row, it names the app it is about, since the reader got here
 * from a list of them. Opened from the app's own screen it does not, since the
 * screen already says.
 *
 * @param props.fileId - The file the report covers; nothing closes the panel.
 * @param props.projectId - The project that file belongs to.
 * @param props.showAppDetails - Names the app above the report.
 * @param props.onClose - Closes the panel.
 */
export function ReportDrawer({
  fileId,
  projectId,
  showAppDetails = false,
  onClose,
}: Readonly<ReportDrawerProps>) {
  const queryClient = useQueryClient();
  const isOrgPiiOn = useOrganization().aiFeatures().pii;
  const organizationId = useOrganization().selectedId();

  const { data: report, isPending } = useQuery({
    ...filePrivacyReportOptions(fileId ?? ''),
    enabled: fileId !== null,
  });

  const { data: aiFeatures, isPending: isAiFeaturesPending } = useQuery({
    ...organizationAiFeaturesOptions(organizationId),
    enabled: isOrgPiiOn && fileId !== null,
  });

  const isPiiOn = isOrgPiiOn && aiFeatures?.pii === true;

  const { data: piiRequest, isPending: isPiiRequestPending } = useQuery(
    piiRequestOptions(fileId ?? '', isPiiOn && fileId !== null)
  );

  /* The server reports a rebuilt PDF rather than answering the request that asked for it. */
  useWebsocketSignal('PrivacyReportCounter', () => {
    if (fileId !== null) {
      void queryClient.invalidateQueries({ queryKey: privacyKeys.fileReport(fileId) });
    }
  });

  const { data: file } = useQuery({ ...fileOptions(fileId ?? ''), enabled: fileId !== null });

  const { data: project } = useQuery({
    ...projectOptions(projectId ?? ''),
    enabled: projectId !== null,
  });

  /* Personal-data detection only holds the report back when it is on at both levels. */
  const isPiiUnknown =
    isOrgPiiOn && aiFeatures?.pii !== false && (isAiFeaturesPending || isPiiRequestPending);

  const isHeldByPii = isPiiOn && PII_HOLDS_REPORT.includes(piiRequest?.status ?? -1);

  return (
    <AkDrawer open={fileId !== null} onOpenChange={(open) => !open && onClose()}>
      <AkDrawerContent className="w-105" data-test-privacy-report-drawer>
        <AkDrawerHeader title={akMT('downloadReport')} closeLabel={akMT('close')} />

        <AkDrawerBody noGutter>
          {showAppDetails ? (
            <div className="py-3.5" data-test-privacy-report-app-details>
              {/* The block naming the app is lifted off the report under it. */}
              <div className="flex flex-col gap-2.5 px-5.25 pt-1.75 pb-5.25 shadow-3">
                <div className="flex items-center gap-2.5">
                  {/* Drawn whether or not there is an icon, so the row keeps its height. */}
                  <span
                    className={`
                      flex size-10 shrink-0 items-center justify-center rounded-xs border
                      border-divider p-1.75
                    `}
                    data-test-privacy-report-app-icon
                  >
                    {file?.icon_url && (
                      <img
                        src={file.icon_url}
                        alt=""
                        className="max-h-full max-w-full object-contain"
                      />
                    )}
                  </span>

                  {project && (
                    <span
                      className={`
                        flex size-10 shrink-0 items-center justify-center rounded-xs border
                        border-divider p-1
                      `}
                    >
                      <AkPlatformIcon platform={project.platform} />
                    </span>
                  )}
                </div>

                <div className="flex flex-col gap-1">
                  <AkTypography variant="h5" data-test-privacy-report-app-name>
                    {file?.name}
                  </AkTypography>

                  <AkTypography
                    variant="h6"
                    color="textSecondary"
                    data-test-privacy-report-app-package-name
                  >
                    {project?.package_name}
                  </AkTypography>
                </div>

                <AkTypography data-test-privacy-report-description>
                  {akMT('privacyModule.downloadReportDescription')}
                </AkTypography>
              </div>
            </div>
          ) : (
            <div>
              <AkTypography className="px-5.25 py-3.5" data-test-privacy-report-description>
                {akMT('privacyModule.downloadReportDescription')}
              </AkTypography>

              <AkDivider color="dark" />
            </div>
          )}

          {fileId !== null && (
            <ReportItem
              fileId={fileId}
              report={report}
              isPending={isPending}
              isHeldByPii={isHeldByPii}
              isPiiUnknown={isPiiUnknown}
            />
          )}
        </AkDrawerBody>
      </AkDrawerContent>
    </AkDrawer>
  );
}
