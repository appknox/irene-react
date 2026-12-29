import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkChip } from '@irene/ui/ak-chip';
import { AkDivider } from '@irene/ui/ak-divider';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { AkTypography } from '@irene/ui/ak-typography';

/** What one integration shows on its card. */
export interface IntegrationCardData {
  id: string;
  title: string;
  description: string;
  logo: string;
  isIntegrated: boolean;
  showSelectButton?: boolean;
  selectButtonText?: string;
}

interface IntegrationCardProps {
  data: IntegrationCardData;
  isLoading?: boolean;
  onIntegrateClick: () => void;
}

/**
 * One integration's tile: what it is, whether it is connected, and the way in.
 *
 * The connected tile offers either the choice the integration still needs or a
 * Manage control beside the connected mark, never both. A tile that is not
 * connected offers Connect instead, which leads out to the organization's own
 * settings, because an integration is connected for the organization and only
 * configured per project.
 *
 * @param props.data - What the tile reads and which controls it offers.
 * @param props.isLoading - Whether the integration's state is still being read.
 * @param props.onIntegrateClick - Called by whichever control the tile offers.
 */
export function IntegrationCard({
  data,
  isLoading,
  onIntegrateClick,
}: Readonly<IntegrationCardProps>) {
  if (isLoading) {
    return (
      <div
        className="m-3.5 flex h-65 w-75 flex-col justify-between rounded-xs border border-border"
        data-test-integration-card-skeleton={data.id}
      >
        <div className="flex flex-col gap-1.75 p-3.5">
          <AkSkeleton variant="circular" width="70px" height="70px" />

          <AkSkeleton variant="rectangular" width="100px" height="21px" />

          <AkSkeleton variant="rectangular" height="57px" />
        </div>

        <div className="flex w-full flex-col">
          <AkDivider color="dark" />

          <div className="flex w-full items-center">
            <AkSkeleton variant="rectangular" width="110px" height="35px" className="m-3.5" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="m-3.5 flex h-65 w-75 flex-col justify-between rounded-xs border border-border"
      data-test-integration-card={data.id}
    >
      <div className="flex flex-col gap-1.75 p-3.5">
        <div className="size-17.5 rounded-full border border-border">
          <img
            src={data.logo}
            alt={data.title}
            className="size-full object-contain"
            data-test-integration-card-logo
          />
        </div>

        <AkTypography variant="subtitle1" data-test-integration-card-title>
          {data.title}
        </AkTypography>

        <AkTypography
          color="textSecondary"
          className="line-clamp-3"
          data-test-integration-card-description
        >
          {data.description}
        </AkTypography>
      </div>

      <div className="flex w-full flex-col">
        <AkDivider color="dark" />

        <div className="flex w-full items-center justify-between">
          {data.isIntegrated && data.showSelectButton && (
            <AkButton
              variant="outlined"
              className="m-3.5"
              onClick={onIntegrateClick}
              data-test-integration-card-select-button
            >
              {data.selectButtonText}
            </AkButton>
          )}

          {data.isIntegrated && !data.showSelectButton && (
            <AkChip
              variant="semi-filled-outlined"
              color="success"
              label={akMT('integrated')}
              className="m-3.5"
              icon={<AkIcon name="material-symbols:check-circle" className="text-success" />}
              data-test-integration-card-integrated-chip
            />
          )}

          {!data.isIntegrated && (
            <AkButton
              variant="outlined"
              color="neutral"
              className="m-3.5"
              leftIcon={<AkIcon name="material-symbols:add" />}
              onClick={onIntegrateClick}
              data-test-integration-card-connect-button
            >
              {akMT('connect')}
            </AkButton>
          )}

          {!data.showSelectButton && data.isIntegrated && (
            <AkButton
              variant="outlined"
              color="neutral"
              className="m-3.5"
              leftIcon={<AkIcon name="material-symbols:settings" />}
              onClick={onIntegrateClick}
              data-test-integration-card-manage-button
            >
              {akMT('manage')}
            </AkButton>
          )}
        </div>
      </div>
    </div>
  );
}
