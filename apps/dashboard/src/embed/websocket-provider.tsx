import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { getSignedInUserId } from '@irene/api/utils/session';
import { useWebsocketConnection } from '@irene/websocket';

import { serverConfigurationOptions } from '@/queries/configuration';
import { userOptions } from '@/queries/user';

/**
 * Holds the account's connection open around an embedded screen.
 *
 * The counterpart of `useDashboardWebsocket` for a screen rendered outside the
 * layout that opens the connection. A record the server names rather than
 * sends — a report whose PDF has finished building — arrives on it and reaches
 * the queries holding that record through the record cache, so this renders
 * inside the providers holding that cache.
 *
 * The room is read from the stored session, since an embedded screen is on
 * none of this app's routes, and nothing is opened until the deployment's
 * configuration has responded, because that names the host to open against.
 *
 * No notice handlers are passed: the host draws the toasts and the unread
 * count on the page the screen renders inside, and showing them here would
 * show each twice.
 *
 * @param props.children - The screen the connection is held open around.
 */
export function EmbedWebsocketProvider({ children }: Readonly<{ children: ReactNode }>) {
  const userId = getSignedInUserId();

  const { data: user } = useQuery({ ...userOptions(userId ?? ''), enabled: userId !== undefined });
  const { isPending: isConfigurationPending } = useQuery(serverConfigurationOptions());
  const socketId = isConfigurationPending ? null : user?.socket_id;

  useWebsocketConnection({ socketId });

  return children;
}
