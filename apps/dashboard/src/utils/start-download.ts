/**
 * Starts a file download without leaving the page.
 *
 * Setting `window.location.href` to a download link counts as a navigation, so
 * the unsaved-changes guard asks "Save your changes?" and a reader can lose
 * their filters. A link clicked in place does not navigate.
 *
 * @param url - The file's address, or an object URL.
 * @param name - The file name to save as; left out, the server's name is used.
 */
export function startDownload(url: string, name = '') {
  const link = document.createElement('a');

  link.href = url;
  link.download = name;
  link.rel = 'noopener';
  link.hidden = true;
  document.body.append(link);
  link.click();
  link.remove();
}
