import { createContext } from 'react';

/**
 * The pathname the host mounted the screen at. The host mounts the screen again
 * when it moves to another component or parent, so for the life of a mount this
 * says which of them the host believes it is on, whatever React has opened since.
 */
export const MountPathContext = createContext('');
