import { Outlet } from '@tanstack/react-router';

import { SideNav } from '@/components/side-nav';
import { TopNav } from '@/components/top-nav';
import { useSidebarState } from '@/hooks/use-sidebar-state';
import { useSignedInUser } from '@/hooks/use-signed-in-user';

import { buildRaspNavItems } from './nav-items';

/**
 * The layout every RASP page sits in.
 *
 * RASP is its own product: it renders the shared navigation with its own
 * items. Apps are protected from RASP's own pages rather than uploaded for a
 * scan, so the bar carries no upload, and no walkthroughs are recorded for it.
 */
export function RaspLayout() {
  const { isCollapsed, toggle } = useSidebarState();
  const user = useSignedInUser();

  return (
    <div className="flex h-screen w-full overflow-hidden" data-test-rasp-layout>
      <SideNav items={buildRaspNavItems()} isCollapsed={isCollapsed} onSidebarToggle={toggle} />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopNav username={user.username} email={user.email} />

        <main className="flex-1 overflow-y-auto bg-background-subtle" data-test-rasp-main>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
