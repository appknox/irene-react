/**
 * Saves a file the browser holds under a name, as a download.
 *
 * @param file - The bytes.
 * @param name - The file name to save it as.
 */
export function saveAs(file: Blob, name: string) {
  const url = URL.createObjectURL(file);
  const anchor = document.createElement('a');

  anchor.href = url;
  anchor.download = name;
  anchor.click();
  URL.revokeObjectURL(url);
}
