import { render, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { UserEndpoints } from '@irene/api/services/user/endpoints';
import { clearStoredSession, storeSession } from '@irene/api/utils/session';
import { akNotify } from '@irene/ui/notify';
import { WEBSOCKET_EVENTS, WEBSOCKET_NOTIFY_TYPE } from '@irene/websocket/testing';

import { buildSession, buildUser, buildUserResponse } from '@tests/factories';
import { server } from '@tests/server';
import { websocketTransport } from '@tests/setup';

import { EmbedProviders } from './providers';

const session = buildSession();

/**
 * Renders an embedded screen for an account the server gave the named room.
 *
 * @param socketId - The room the account's events are published to.
 */
const renderEmbeddedScreen = (socketId: string | null) => {
  server.use(
    http.get(`*/${UserEndpoints.detail(session.userId)}`, () =>
      HttpResponse.json(buildUserResponse(buildUser({ id: session.userId, socket_id: socketId })))
    )
  );

  render(
    <EmbedProviders>
      <p>embedded</p>
    </EmbedProviders>
  );
};

describe('EmbedWebsocketProvider', () => {
  beforeEach(() => {
    storeSession(session);
  });

  it('opens the room the account names, so an embedded screen hears the server', async () => {
    renderEmbeddedScreen('a-room');

    await waitFor(() => expect(websocketTransport.room).toBe('a-room'));
  });

  it('opens nothing for an account the server gave no room', async () => {
    renderEmbeddedScreen(null);

    await waitFor(() => expect(websocketTransport.room).toBeUndefined());
  });

  it('opens nothing when there is no session to read a room from', async () => {
    clearStoredSession();

    renderEmbeddedScreen('a-room');

    await waitFor(() => expect(websocketTransport.room).toBeUndefined());
  });

  it('leaves a message the server sends to the host, which already shows it', async () => {
    const success = vi.spyOn(akNotify, 'success');

    renderEmbeddedScreen('a-room');

    await waitFor(() => expect(websocketTransport.room).toBe('a-room'));

    websocketTransport.emit(WEBSOCKET_EVENTS.message, {
      message: 'A scan finished',
      notifyType: WEBSOCKET_NOTIFY_TYPE.success,
    });

    expect(success).not.toHaveBeenCalled();
  });
});
