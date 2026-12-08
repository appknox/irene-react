import { useSuspenseQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { queryClient } from '@irene/api';
import { getStoredSession } from '@irene/api/utils/session';

import { loadConfiguration } from '@/actions/load-configuration';
import { loadOrganizationContext, loadRemainingUserContext } from '@/actions/setup-user-context';

/**
 * Loads what every screen of this app assumes is already there.
 *
 * A screen reads the organization and the deployment's configuration from
 * stores the signed-in routes fill. Rendered outside those routes, nothing
 * fills them, so this does.
 *
 * The data alone: the support widget and the guides belong to the host page,
 * which installs its own.
 *
 * The screen waits for the organization alone. Which sections of a screen
 * exist at all turns on who this account is there, so drawing before that is
 * known means drawing half a screen and filling the rest in after. The host
 * keeps its own placeholder up for that one wait.
 *
 * Everything else — the catalogue, the hosts the product links to, StoreKnox,
 * the account itself — follows in the background: no screen is made of it, and
 * a page that reads any of it asks for the same answers itself.
 *
 * Loaded once per session: later screens find it done and draw at once.
 *
 * @param props.children - The screen to render.
 */
export function ScreenContext({ children }: Readonly<{ children: ReactNode }>) {
  useSuspenseQuery({
    queryKey: ['embed', 'context'],

    queryFn: async () => {
      const session = getStoredSession();

      try {
        await loadConfiguration(queryClient);

        if (session) {
          await loadOrganizationContext(queryClient, session.userId);

          void loadRemainingUserContext(queryClient, session.userId);
        }
      } catch {
        return false;
      }

      return true;
    },

    staleTime: Infinity,
  });

  return children;
}
