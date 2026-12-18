/** The profile choice that pins none. */
export const NO_PROFILE = 'none';

/**
 * States a binary's size in megabytes, to one decimal.
 *
 * @param file - The binary.
 * @returns The size, e.g. `48.2`.
 */
export const megabytesOf = (file: File) => (file.size / 1_048_576).toFixed(1);
