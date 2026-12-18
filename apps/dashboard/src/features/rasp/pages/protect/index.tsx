import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useMemo, useRef, useState } from 'react';

import { RaspService, type ApiRaspProtectionMode } from '@irene/api/services/rasp';
import { akMT } from '@irene/translations/intl';
import { AkAlert, AkAlertDescription } from '@irene/ui/ak-alert';
import { AkButton } from '@irene/ui/ak-button';
import { AkRouterLink } from '@irene/ui/ak-router-link';
import { AkTypography } from '@irene/ui/ak-typography';

import {
  isRaspBuildSettled,
  RASP_BUILD_POLL_LIMIT,
  raspAppsKeys,
  raspBuildOptions,
} from '@/features/rasp/queries/apps';

import { RaspPage } from '@/features/rasp/components/rasp-page';
import { RaspPanel, RaspPanelBody } from '@/features/rasp/components/rasp-panel';
import { RaspSectionHeader } from '@/features/rasp/components/rasp-section-header';
import { RaspLoadingState } from '@/features/rasp/components/rasp-states';
import { useRaspCan, useRaspMe } from '@/features/rasp/hooks/use-rasp-me';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspAppsOptions, raspProfilesOptions } from '@/features/rasp/queries/common';
import { raspRefusalText } from '@/features/rasp/utils/refusal';

import { RaspProtectBinaryStep } from './components/protect-binary-step';
import { RaspProtectBuildResult } from './components/protect-build-result';
import { RaspProtectCapabilities } from './components/protect-capabilities';
import { RaspProtectOptionsStep } from './components/protect-options-step';
import { RaspProtectReviewStep } from './components/protect-review-step';
import { RaspProtectStepper, type ProtectStep } from './components/protect-stepper';
import { NO_PROFILE } from './utils';

/** The binaries the hosted flow wraps. */
const WRAPPABLE_BINARY = /\.(apk|aab)$/i;

/** What a build request is made of; the same parts keep the same idempotency key. */
type BuildRequest = readonly [File, string, string, ApiRaspProtectionMode];

/**
 * Keeps one idempotency key per build request, so starting the same file, app,
 * profile and mode again opens the same build rather than a second one, and
 * any change starts a new one.
 *
 * @returns A function giving the key for a request.
 */
function useIdempotencyKey() {
  const held = useRef<{ request: BuildRequest; key: string } | null>(null);

  return (request: BuildRequest) => {
    if (held.current?.request.every((part, index) => part === request[index])) {
      return held.current.key;
    }

    const key = crypto.randomUUID();
    held.current = { request, key };

    return key;
  };
}

/** Props for `RaspProtectPage`. */
interface RaspProtectPageProps {
  initialAppId?: string;
  buildId?: string;
}

/**
 * Protects a finished build: upload an APK or AAB, choose how it is protected,
 * review it, and follow the wrapper until the protected build can be
 * downloaded. Nothing in the app's source changes.
 *
 * The build's id is put in the address once it is queued, so a refresh follows
 * the same build rather than starting over; the binary is never re-sent. What
 * the app may claim is shown before any choice. Starting a build needs
 * `enrollments:write`; a member without it is told so before they upload.
 *
 * @param props.initialAppId - The app the flow was opened from, chosen when it is an Android app.
 * @param props.buildId - The build to follow, from the address.
 */
export function RaspProtectPage({
  initialAppId = '',
  buildId = '',
}: Readonly<RaspProtectPageProps>) {
  const organizationId = useRaspOrganizationId();
  const navigate = useNavigate({ from: '/dashboard/rasp/apps/protect' });
  const queryClient = useQueryClient();
  const keyFor = useIdempotencyKey();

  const apps = useQuery(raspAppsOptions(organizationId));
  const profiles = useQuery(raspProfilesOptions(organizationId));
  const build = useQuery(raspBuildOptions(organizationId, buildId));
  const me = useRaspMe();
  const canProtect = useRaspCan('enrollments:write');

  const [step, setStep] = useState<ProtectStep>(0);
  const [file, setFile] = useState<File | null>(null);
  const [chosenAppId, setChosenAppId] = useState(initialAppId);
  const [profileId, setProfileId] = useState(NO_PROFILE);
  const [mode, setMode] = useState<ApiRaspProtectionMode>('monitor');
  const [error, setError] = useState('');

  const androidApps = useMemo(
    () => (apps.data ?? []).filter((app) => app.platform === 'android'),
    [apps.data]
  );

  const appId = androidApps.some((app) => app.appId === chosenAppId)
    ? chosenAppId
    : (androidApps[0]?.appId ?? '');

  const profile = profiles.data?.find((candidate) => candidate.id === profileId);

  const upload = useMutation({
    mutationFn: (binary: File) =>
      RaspService.uploadBuild(organizationId, appId, {
        file: binary,
        profile: profile ? { id: profile.id, revision: profile.revision } : null,
        protectionMode: mode,
        idempotencyKey: keyFor([binary, appId, profileId, mode]),
      }),
    onMutate: () => setError(''),
    onSuccess: ({ buildId: queued }) =>
      navigate({ search: (search) => ({ ...search, build: queued }), replace: true }),
    onError: (refusal) => setError(raspRefusalText(refusal)),
  });

  const chooseFile = (candidate: File | null) => {
    const isWrappable = !candidate || WRAPPABLE_BINARY.test(candidate.name);

    setError(isWrappable ? '' : akMT('rasp.apps.protect.wrongBinary'));
    setFile(isWrappable ? candidate : null);
  };

  const hasBuild = Boolean(buildId);
  const canContinue = step > 0 || Boolean(file && appId);

  /* Read on every render the build's answers cause, which is when the count moves. */
  const reads = queryClient.getQueryState(
    raspAppsKeys.build(organizationId, buildId)
  )?.dataUpdateCount;

  const didNotSettle =
    build.data && !isRaspBuildSettled(build.data) && (reads ?? 0) >= RASP_BUILD_POLL_LIMIT;

  const pageError = [
    error,
    build.isError ? raspRefusalText(build.error) : '',
    didNotSettle ? akMT('rasp.apps.protect.didNotSettle') : '',
  ].filter(Boolean);

  return (
    <RaspPage>
      <RaspSectionHeader
        breadcrumbs={[
          {
            title: akMT('rasp.apps.title'),
            link: <AkRouterLink to="/dashboard/rasp/apps">{akMT('rasp.apps.title')}</AkRouterLink>,
          },
          { title: akMT('rasp.apps.protect.title') },
        ]}
        title={akMT('rasp.apps.protect.title')}
        subtitle={akMT('rasp.apps.protect.subtitle')}
      />

      {me.data && !canProtect && (
        <AkAlert variant="warning" data-test-rasp-protect-not-allowed>
          <AkAlertDescription>{akMT('rasp.apps.protect.notAllowed')}</AkAlertDescription>
        </AkAlert>
      )}

      {pageError.map((message) => (
        <AkAlert key={message} variant="error" data-test-rasp-protect-error>
          <AkAlertDescription>{message}</AkAlertDescription>
        </AkAlert>
      ))}

      {appId && <RaspProtectCapabilities appId={appId} />}

      <RaspProtectStepper step={hasBuild ? 3 : step} />

      <div className="grid grid-cols-[minmax(0,1fr)_320px] items-start gap-4 max-lg:grid-cols-1">
        <div className="flex min-w-0 flex-col gap-4">
          {hasBuild &&
            (build.data ? (
              <RaspProtectBuildResult build={build.data} updatedAt={build.dataUpdatedAt} />
            ) : (
              <RaspPanel title={akMT('rasp.apps.protect.result.title')}>
                <RaspLoadingState label={akMT('rasp.apps.protect.loadingBuild')} />
              </RaspPanel>
            ))}

          {!hasBuild && step === 0 && (
            <RaspProtectBinaryStep
              file={file}
              apps={androidApps}
              appId={appId}
              onFile={chooseFile}
              onAppId={setChosenAppId}
            />
          )}

          {!hasBuild && step === 1 && (
            <RaspProtectOptionsStep
              mode={mode}
              profileId={profileId}
              profiles={profiles.data ?? []}
              onMode={setMode}
              onProfileId={setProfileId}
            />
          )}

          {!hasBuild && step === 2 && (
            <RaspProtectReviewStep file={file} appId={appId} mode={mode} profile={profile} />
          )}

          {!hasBuild && (
            <div className="flex items-center gap-2" data-test-rasp-protect-actions>
              <AkButton
                variant="outlined"
                color="neutral"
                disabled={step === 0}
                onClick={() => setStep((current) => (current === 2 ? 1 : 0))}
              >
                {akMT('rasp.apps.protect.back')}
              </AkButton>

              <AkTypography
                variant="body2"
                color="textSecondary"
                className="flex-1 text-right"
                noWrap
              >
                {step === 0 && file?.name}
                {step === 1 && profile && akMT('rasp.apps.protect.profileSelected')}
              </AkTypography>

              {step < 2 ? (
                <AkButton disabled={!canContinue} onClick={() => setStep(step === 0 ? 1 : 2)}>
                  {akMT('rasp.apps.protect.continue')}
                </AkButton>
              ) : (
                <AkButton
                  disabled={!file || !appId || !canProtect}
                  loading={upload.isPending}
                  onClick={() => file && upload.mutate(file)}
                  data-test-rasp-protect-start
                >
                  {akMT('rasp.apps.protect.startBuild')}
                </AkButton>
              )}
            </div>
          )}
        </div>

        <RaspPanel title={akMT('rasp.apps.protect.wrapperTitle')}>
          <RaspPanelBody>
            <AkTypography variant="body2">{akMT('rasp.apps.protect.wrapperDoes')}</AkTypography>

            <AkTypography variant="body2" color="textSecondary">
              {akMT('rasp.apps.protect.wrapperCaution')}
            </AkTypography>
          </RaspPanelBody>
        </RaspPanel>
      </div>
    </RaspPage>
  );
}
