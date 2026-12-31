import { Link } from '@tanstack/react-router';
import dayjs from 'dayjs';
import { useId, useState } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiRaspAppOverviewRow } from '@irene/api/services/rasp';

import { RaspKeyValues } from '@/features/rasp/components/rasp-key-values';
import { RaspTimestamp } from '@/features/rasp/components/rasp-timestamp';
import { useRaspCan } from '@/features/rasp/hooks/use-rasp-me';
import { AppIcon, PlatformCell } from '@/features/rasp/pages/apps/components/apps-cells';

import { isRaspLicenceExpired } from '../utils';

/**
 * What is done to the app from its page: a wrapped app gets a new build, and
 * an SDK app, whose builds the customer makes, a changed policy. An expired
 * licence allows no new build, and says so.
 */
function AppAction({
  appId,
  overview,
}: Readonly<{ appId: string; overview: ApiRaspAppOverviewRow }>) {
  const reasonId = useId();
  const canProtect = useRaspCan('enrollments:write');
  const canWritePolicy = useRaspCan('policy:write');

  if (overview.app.path === 'sdk') {
    return (
      canWritePolicy && (
        <AkButton asChild>
          <Link to="/dashboard/rasp/apps/$appId/policy" params={{ appId }}>
            {akMT('rasp.apps.detail.changeProtections')}
          </Link>
        </AkButton>
      )
    );
  }

  if (!canProtect) {
    return null;
  }

  if (isRaspLicenceExpired(overview)) {
    return (
      <span className="flex flex-col items-end gap-1">
        <AkButton disabled aria-describedby={reasonId}>
          {akMT('rasp.apps.detail.protectNewBuild')}
        </AkButton>

        <AkTypography tag="span" id={reasonId} variant="body2" color="textSecondary">
          {akMT('rasp.apps.detail.licenceExpired')}
        </AkTypography>
      </span>
    );
  }

  return (
    <AkButton asChild data-test-rasp-protect-action>
      <Link to="/dashboard/rasp/apps/protect" search={{ app: appId }}>
        {akMT('rasp.apps.detail.protectNewBuild')}
      </Link>
    </AkButton>
  );
}

/** Until when the app is licensed, as far as rasp-api says. */
function licenceText(overview: ApiRaspAppOverviewRow) {
  const { state, operationVerdict, endsAt } = overview.licence;
  const date = endsAt ? dayjs(endsAt).format('D MMM YYYY') : '';

  if (isRaspLicenceExpired(overview)) {
    return date
      ? akMT('rasp.apps.detail.expiredOn', { date })
      : akMT('rasp.apps.detail.licenceExpired');
  }

  if (operationVerdict !== 'allowed') {
    return akMT('rasp.apps.detail.licenceRefused', { state });
  }

  return date
    ? akMT('rasp.apps.detail.activeUntil', { date })
    : akMT('rasp.apps.detail.activeWithoutEnd');
}

/** The facts of the newest build that did not fail, the policy and the licence. */
function appFacts(overview: ApiRaspAppOverviewRow) {
  const { app, latestBuild, currentPolicy } = overview;
  const none = akMT('rasp.common.none');

  return [
    { id: 'buildId', label: akMT('rasp.apps.detail.buildId'), value: latestBuild?.id ?? none },
    {
      id: 'protectedVia',
      label: akMT('rasp.apps.detail.protectedVia'),
      value:
        app.path === 'wrapped' || app.path === 'sdk'
          ? akMT(`rasp.apps.list.protectedVia.${app.path === 'sdk' ? 'sdk' : 'wrapper'}`)
          : none,
    },
    {
      id: 'profile',
      label: akMT('rasp.apps.detail.profile'),
      value: latestBuild?.profile ?? none,
    },
    {
      id: 'protectedOn',
      label: akMT('rasp.apps.detail.protectedOn'),
      value: latestBuild?.createdAt ? (
        <RaspTimestamp iso={latestBuild.createdAt} withRelative={false} />
      ) : (
        none
      ),
    },
    {
      id: 'policy',
      label: akMT('rasp.apps.detail.policy'),
      value: currentPolicy
        ? akMT('rasp.apps.detail.policyReach', {
            version: currentPolicy.version,
            percent: currentPolicy.rolloutPercent,
          })
        : none,
    },
    { id: 'licence', label: akMT('rasp.apps.detail.licence'), value: licenceText(overview) },
  ];
}

/** Props for `RaspAppHeader`. */
interface RaspAppHeaderProps {
  appId: string;
  name: string | null;
  iconUrl: string | null;
  overview: ApiRaspAppOverviewRow | undefined;
  isPending: boolean;
}

/**
 * The card at the top of an app's page: what the app is, what is done to it,
 * and, asked for, the facts of what protects it.
 *
 * @param props.appId - The app's package name.
 * @param props.name - The app's name, null while rasp-api does not send one.
 * @param props.iconUrl - The app's icon, null for the letter that stands in for it.
 * @param props.overview - The app's overview, undefined until it is read.
 * @param props.isPending - Whether the overview is still being read.
 */
export function RaspAppHeader({
  appId,
  name,
  iconUrl,
  overview,
  isPending,
}: Readonly<RaspAppHeaderProps>) {
  const [isOpen, setIsOpen] = useState(false);
  const factsId = useId();
  const platform = overview?.app.platform;

  return (
    <section
      className="overflow-hidden rounded-lg border border-border bg-background"
      data-test-rasp-app-header
    >
      <div className="flex flex-wrap items-center justify-between gap-4 p-4">
        <div className="flex min-w-0 items-center gap-3">
          <AppIcon iconUrl={iconUrl} name={name ?? appId} />

          <div className="min-w-0">
            <AkTypography tag="h1" variant="h5" noWrap title={name ?? appId}>
              {name ?? appId}
            </AkTypography>

            {name && (
              <AkTypography variant="body2" color="textSecondary" noWrap title={appId}>
                {appId}
              </AkTypography>
            )}
          </div>
        </div>

        {isPending && <AkSkeleton className="h-9 w-40" />}
        {overview && <AppAction appId={appId} overview={overview} />}
      </div>

      {isPending && (
        <div className="border-t border-border px-4 py-3">
          <AkSkeleton className="h-10 w-40" />
        </div>
      )}

      {overview && (
        <div className="flex flex-col gap-4 border-t border-border px-4 py-3">
          <div className="flex items-center justify-between gap-3">
            {platform ? <PlatformCell platform={platform} /> : <span />}

            <AkButton
              variant="text"
              size="sm"
              aria-expanded={isOpen}
              aria-controls={factsId}
              onClick={() => setIsOpen((open) => !open)}
            >
              {isOpen ? akMT('rasp.apps.detail.showLess') : akMT('rasp.apps.detail.showMore')}
            </AkButton>
          </div>

          <div id={factsId} hidden={!isOpen}>
            <RaspKeyValues rows={appFacts(overview)} />
          </div>
        </div>
      )}
    </section>
  );
}
