import { raiseWebsocketSignal } from '@irene/websocket';

import { mountIreneComponent } from './mount-component';

/* Ember loads this with a script tag, which cannot read a module's exports. */
declare global {
  var __ireneEmbed:
    | {
        mountIreneComponent: typeof mountIreneComponent;
        raiseWebsocketSignal: typeof raiseWebsocketSignal;
      }
    | undefined;
}

/*
  The host holds the socket where it has one of its own, so what arrives on it is
  handed in here rather than this bundle opening a second connection to the same
  room. A screen listens for the subject either way.
*/
globalThis.__ireneEmbed = { mountIreneComponent, raiseWebsocketSignal };
