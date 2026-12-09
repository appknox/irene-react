/*
  What the list of an account's projects is drawn from, kept beside the components that
  draw it so neither file exports anything but components.
*/

/** The page sizes irene offers on this list. */
export const PROJECT_PAGE_SIZES = [5, 10, 20];

/**
 * One project on the account, however it got there.
 *
 * A project already on the account is recorded as its place there, which names
 * the project by id alone, so the project itself is read to name it. One chosen
 * in this sitting is not written yet and has no such place.
 *
 * @interface ListedProject
 * @property {string} key - What tells this row from the others.
 * @property {number} projectId - The project to name.
 * @property {number} [onAccountId] - Its place on the account, for one already written there.
 */
export interface ListedProject {
  key: string;
  projectId: number;
  onAccountId?: number;
}
