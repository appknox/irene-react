import { useState, type ReactNode } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import { AkTypography } from '@irene/ui/ak-typography';

import { useOrganization } from '@/hooks/use-organization';

import { OrganizationNameModal } from './organization-name-modal';

/** What a screen puts beside the name. */
interface OrganizationNameHeaderProps {
  offersRename?: boolean;
  action?: ReactNode;
}

/**
 * The organization's name, or the control to give it one.
 *
 * Only an owner may name it, so anyone else is told why the control is closed
 * to them. Naming and renaming open the same modal, which is this header's
 * own, so the rename belongs here too rather than being driven from outside by
 * a screen handed the way to open it. What else sits beside the name is the
 * screen's own: the way through to the settings on the organization screen.
 *
 * @param props.offersRename - Whether this screen offers the rename, which the settings screen does.
 * @param props.action - What else to put beside the name.
 */
export function OrganizationNameHeader({
  offersRename = false,
  action,
}: Readonly<OrganizationNameHeaderProps>) {
  const { selected, me } = useOrganization();
  const [isNaming, setIsNaming] = useState(false);

  const name = selected?.name ?? '';

  /*
    The organization is loaded by the screen around this header, so until it is
    there, there is nothing to say about its name. Without this the header
    offers to name an organization that already has one.
  */
  const isLoading = selected === null;
  const isOwner = Boolean(me?.is_owner);

  return (
    <div
      className="
        flex items-center justify-between gap-3.5 rounded-xs border border-border bg-background
        p-3.5
      "
    >
      {isLoading ? (
        <div className="flex flex-col gap-1" data-test-org-name-loading>
          <AkTypography tag="span" color="textSecondary">
            {akMT('organizationName')}
          </AkTypography>

          <AkSkeleton width="12rem" height="1.5rem" />
        </div>
      ) : (
        <OrganizationName
          name={name}
          isOwner={isOwner}
          isAdmin={Boolean(me?.is_admin)}
          onAdd={() => setIsNaming(true)}
        />
      )}

      {/* irene offers the rename to an owner of an organization that already has a name. */}
      {offersRename && isOwner && name !== '' && (
        <AkButton
          variant="outlined"
          onClick={() => setIsNaming(true)}
          data-test-organization-settings-rename
        >
          <AkIcon name="material-symbols:edit" />

          {akMT('editName')}
        </AkButton>
      )}

      {action}

      <OrganizationNameModal
        isOpen={isNaming}
        currentName={name}
        onClose={() => setIsNaming(false)}
      />
    </div>
  );
}

/** What the name's place holds once the organization is there. */
interface OrganizationNameProps {
  name: string;
  isOwner: boolean;
  isAdmin: boolean;
  onAdd: () => void;
}

/**
 * The organization's name, or the control that gives it one.
 *
 * @param props.name - The name, empty where it has none.
 * @param props.isOwner - Whether the account owns the organization, which is who may name it.
 * @param props.isAdmin - Whether the account administers it, which the refusal names.
 * @param props.onAdd - Opens the modal that names it.
 */
function OrganizationName({ name, isOwner, isAdmin, onAdd }: Readonly<OrganizationNameProps>) {
  if (name !== '') {
    return (
      <div className="flex flex-col gap-1">
        <AkTypography tag="span" color="textSecondary" data-test-org-name-label>
          {akMT('organizationName')}
        </AkTypography>

        <AkTypography variant="subtitle1" data-test-org-name>
          {name}
        </AkTypography>
      </div>
    );
  }

  /* The refusal names the standing, so it says what this account is. */
  const adminOrMember = isAdmin ? 'admin' : 'member';
  const standing = isOwner ? 'owner' : adminOrMember;

  return (
    <AkTooltip
      title={akMT('organizationNameAddNotPermitted', { type: standing })}
      arrow
      side="bottom"
      align="start"
      disabled={isOwner}
      className="max-w-80 p-1.75 whitespace-normal"
    >
      <span className="inline-flex">
        <AkButton
          variant="outlined"
          disabled={!isOwner}
          onClick={onAdd}
          className="
            border-dashed bg-primary/20 shadow-none
            disabled:border-foreground-disabled disabled:bg-neutral-100
            disabled:text-foreground-disabled
          "
          data-test-org-name-add
        >
          <AkIcon name="material-symbols:add" />

          {akMT('addOrgName')}
        </AkButton>
      </span>
    </AkTooltip>
  );
}
