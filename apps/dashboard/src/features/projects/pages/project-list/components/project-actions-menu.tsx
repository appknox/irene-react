import { memo, useEffect, useState, type MouseEvent } from 'react';

import {
  AkMenu,
  AkMenuContent,
  AkMenuItem,
  AkMenuSeparator,
  AkMenuTrigger,
} from '@irene/ui/ak-menu';

import { requestHostNavigation } from '@irene/ember-bridge/host-navigation';
import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';
import type { ApiProject } from '@irene/api/services/project';
import type { IconName } from '@irene/ui/icons/sets';

import { useOrganization } from '@/hooks/use-organization';
import { hasMultipleFiles, hasRowActions, isLegacyKnoxIqScan } from '@/relations/project';

interface ActionMenuItem {
  key: string;
  group?: string;
  label: string;
  icon: IconName;
  address: string;
}

/*
  The menu sits inside a row and a card that are themselves links to the file,
  so a click that is handled here must not reach them.

  The address cannot go through `openThroughHost`: the menu marks the click
  handled before this runs, which that helper reads as someone else having
  taken it. The modifier check it makes is repeated here instead, so a click
  with one still opens a tab of its own.
*/
function openMenuItem(event: MouseEvent<HTMLAnchorElement>, address: string) {
  event.stopPropagation();

  const opensElsewhere =
    event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0;

  if (opensElsewhere) {
    return;
  }

  event.preventDefault();
  requestHostNavigation(address);
}

/*
  The card wraps the whole of itself in a link, and stopping the click from
  spreading does not stop the browser following that link: only preventing the
  default does. Opening the menu must do both, or the file opens behind it.
*/
function openMenu(event: MouseEvent<HTMLButtonElement>) {
  event.stopPropagation();
  event.preventDefault();
}

interface ProjectActionsMenuProps {
  project: ApiProject;
}

/**
 * What can be done with the project, behind the row's own menu.
 *
 * Every entry leaves this screen for a page the host still serves, so each is
 * a real anchor handed to the host on a plain click: a modifier-click still
 * opens it in a tab of its own.
 *
 * @param props.project - The project the entries act on.
 */
const ProjectActionsMenuContent = function ProjectActionsMenu({
  project,
}: Readonly<ProjectActionsMenuProps>) {
  const [isOpen, setIsOpen] = useState(false);

  /*
    The trigger travels with the row, so a scroll either way leaves the menu
    pointing at where the row used to be, and takes the trigger out of view.
    It is closed instead, which is what a reader who has scrolled away meant.
  */
  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    const close = () => setIsOpen(false);

    // Listened for a frame late, because opening the menu can itself scroll it into view.
    const frame = requestAnimationFrame(() =>
      document.addEventListener('scroll', close, { capture: true, passive: true })
    );

    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('scroll', close, { capture: true });
    };
  }, [isOpen]);

  const organization = useOrganization();
  const file = project.last_file;

  /*
    KnoxIQ replaced the comparison, so it is offered only to an organization
    that does not have KnoxIQ, or on a file scanned before it.
  */
  const hasKnoxIq = organization.aiFeatures().knoxiq;
  const isComparable = file !== null && (!hasKnoxIq || isLegacyKnoxIqScan(file));

  const menuItems: ActionMenuItem[] = [
    ...(hasMultipleFiles(project) && isComparable
      ? ([
          {
            key: 'compare',
            group: akMT('fileLevel'),
            label: akMT('compare'),
            icon: 'material-symbols:compare-arrows',
            address: `/dashboard/choose/${file?.id}`,
          },
        ] satisfies ActionMenuItem[])
      : []),
    ...(hasMultipleFiles(project)
      ? ([
          {
            key: 'all-uploads',
            group: akMT('projectLevel'),
            label: akMT('allUploads'),
            icon: 'material-symbols:apps',
            address: `/dashboard/project/${project.id}/files`,
          },
        ] satisfies ActionMenuItem[])
      : []),
    {
      key: 'settings',
      label: akMT('settings'),
      icon: 'material-symbols:settings',
      address: `/dashboard/project/${project.id}/settings`,
    },
  ];

  return (
    <AkMenu open={isOpen} onOpenChange={setIsOpen}>
      <AkMenuTrigger asChild>
        {/* The trigger keeps its hover background while the menu it opened is up. */}
        <AkIconButton
          size="small"
          className="data-[state=open]:bg-hover-light [&_svg]:size-5.25"
          disabled={!hasRowActions(project)}
          aria-label={akMT('action')}
          onClick={openMenu}
          data-test-project-action-trigger
        >
          <AkIcon name="material-symbols:more-vert" />
        </AkIconButton>
      </AkMenuTrigger>

      {/* The pointer is filled with the menu's edge, which is what shows it against a white card. */}
      <AkMenuContent
        align="start"
        arrow
        arrowClassName="fill-border"
        sideOffset={4}
        onClick={(event) => event.stopPropagation()}
      >
        {menuItems.map((item, index) => (
          <div key={item.key}>
            {item.group && (
              <AkTypography
                tag="span"
                fontWeight="bold"
                className={cn('block px-1.75 pb-1.75 text-sm', index > 0 && 'pt-1.75')}
              >
                {item.group}
              </AkTypography>
            )}

            <AkMenuItem asChild>
              <a
                href={item.address}
                onClick={(event) => openMenuItem(event, item.address)}
                className="p-1.75"
                data-test-project-action-item={item.key}
              >
                <AkIcon name={item.icon} className="size-5.25 text-foreground" />

                {item.label}
              </a>
            </AkMenuItem>

            {index < menuItems.length - 1 && <AkMenuSeparator />}
          </div>
        ))}
      </AkMenuContent>
    </AkMenu>
  );
};

export const ProjectActionsMenu = memo(ProjectActionsMenuContent);
