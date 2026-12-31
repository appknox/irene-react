import { Link, Outlet } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';

import { SideNav } from '@/components/side-nav';
import { TopNav } from '@/components/top-nav';
import { useRaspCan } from '@/features/rasp';
import { useSidebarState } from '@/hooks/use-sidebar-state';
import { useSignedInUser } from '@/hooks/use-signed-in-user';

import { buildRaspNavItems } from './nav-items';

/**
 * The layout every RASP page sits in.
 *
 * RASP is its own product: it renders the shared navigation with its own
 * items. Apps are protected from RASP's own pages rather than uploaded for a
 * scan, so the bar carries "Protect an app" where the dashboard's carries the
 * upload, for a member who may enrol, and no walkthroughs are recorded for it.
 */
export function RaspLayout() {
  const { isCollapsed, toggle } = useSidebarState();
  const user = useSignedInUser();
  const canProtect = useRaspCan('enrollments:write');

  return (
    <div className="flex h-screen w-full overflow-hidden" data-test-rasp-layout>
      <SideNav items={buildRaspNavItems()} isCollapsed={isCollapsed} onSidebarToggle={toggle} />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopNav username={user.username} email={user.email}>
          {canProtect && (
            <AkButton asChild data-test-rasp-top-nav-protect-action>
              <Link to="/dashboard/rasp/apps/protect">
                <AkIcon name="material-symbols:add" />
                {akMT('rasp.protectAnApp')}
              </Link>
            </AkButton>
          )}
        </TopNav>

        <main className="flex-1 overflow-y-auto bg-background-subtle" data-test-rasp-main>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
