/*
  The configuration keys this server re-serves as `/runtimeconfig.js`.

  One document per app, one config for both: the React app reads these through
  `@irene/config`, the Ember app through its own ENVHandler, and both resolve a
  key the same way — injected here first, then whatever their build baked in,
  then their own fallback. The two lists of fallbacks are kept identical by
  `packages/config/src/parity.test.ts`, which also fails if this list drifts
  from either app's.

  None of it is secret: it is served to the browser by design, which is why it
  lives in the environment and not in either bundle.
*/
module.exports = [
  'IRENE_API_HOST',
  'IRENE_SHOW_LICENSE',
  'IRENE_ENABLE_PENDO',
  'IRENE_ENABLE_MARKETPLACE',
  'IRENE_POSTHOG_API_KEY',
  'IRENE_POSTHOG_API_HOST',
  'IRENE_JIRA_SECURITY_INSTALL_URL',
  'ENTERPRISE',
  'WHITELABEL_ENABLED',
  'WHITELABEL_NAME',
  'WHITELABEL_LOGO',
  'WHITELABEL_THEME',
  'WHITELABEL_FAVICON',
  'IRENE_MERCER_DOWNLOAD_URL',
];
