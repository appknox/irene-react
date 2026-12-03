/*
  What the two consumers that cannot import this source read.

  The deployed server requires it and the Ember app loads it with a script tag,
  so both answer a URL with the same rule the React app compiles in. Built to
  one UMD file by `vite.migrated-routes.config.ts`.
*/

export { REACT_OWNED_PATHS } from './migrated-routes.ts';
export { findEmberPath, isReactOwned, ownsPath } from './match.ts';
export { rememberAttempt } from './redirect-loop-guard.ts';
