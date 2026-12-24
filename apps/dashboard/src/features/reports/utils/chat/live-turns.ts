/*
  Turns sent from this page, as against turns loaded already finished. Only a
  turn the reader watched finish opens the form it asks for (the save drawer for
  "save this"); reopening the conversation later shows the same turn without
  taking the page over. Held here rather than in a component because sending
  the first message moves the page to the conversation's own route.
*/
const liveTurns = new Set<number>();

/**
 * Remembers that a turn was sent from this page.
 *
 * @param id - The turn.
 */
export const markTurnLive = (id: number) => {
  liveTurns.add(id);
};

/**
 * Whether a turn was sent from this page and has not yet opened its form.
 *
 * @param id - The turn.
 * @returns True until `takeTurnLive` is called for it.
 */
export const isTurnLive = (id: number) => liveTurns.has(id);

/**
 * Uses up a turn's live mark, so its form opens once.
 *
 * @param id - The turn.
 * @returns Whether it was live.
 */
export const takeTurnLive = (id: number) => liveTurns.delete(id);
