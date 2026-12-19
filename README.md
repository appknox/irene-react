# irene-react

The React dashboard that is replacing **irene**, the Ember dashboard. Until the
replacement is complete both apps ship in one container image, behind one
origin, and share one session, one configuration and one list of which app owns
which route.

This README is the explicit version: what is here, how a URL reaches an app,
how to migrate a screen, and what to run.

![The embed and the server pathway](packages/ember-bridge/docs/embed-and-server-architecture.png)

---

## Layout

| Path                                                         | What it is                                                                   |
| ------------------------------------------------------------ | ---------------------------------------------------------------------------- |
| `apps/dashboard`                                             | The React app. Vite, React 19, TanStack Router and Query, Tailwind v4.       |
| `apps/irene`                                                 | The Ember app, vendored. Outside the pnpm workspace; installs with `npm ci`. |
| `packages/ember-bridge`                                      | Everything the two apps must agree on while the migration runs.              |
| `packages/config`                                            | Runtime configuration: the keys, their fallbacks, and how a value resolves.  |
| `packages/api`                                               | The API client, query options and stores.                                    |
| `packages/ui`                                                | Components, icons and the Tailwind theme.                                    |
| `packages/translations`                                      | `en.json`, `ja.json` and the `akMT` helper.                                  |
| `packages/constants`, `packages/enums`, `packages/websocket` | Shared values and the socket client.                                         |
| `deploy/`                                                    | `build-bundle.ts`, the Node server it bundles, and the Dockerfile.           |

pnpm workspaces with Turborepo. `apps/irene` is deliberately **not** a workspace
package: it keeps its own `package-lock.json` and its own `node_modules` so the
vendored app stays byte-comparable with upstream.

---

## Which app serves a URL

One list decides, and both apps plus the server read it.

```ts
// packages/ember-bridge/src/migrated-routes.ts
export const REACT_OWNED_PATHS: readonly string[] = [];
// e.g. ['/login', '/dashboard/settings/*'] once those screens are React's
```

**Ember is the default.** It still has every screen, so a path nobody has listed
reaches the app that can render it. The list names the exceptions — the routes
React has taken over. It is empty at the start of the migration and holds every
route at the end.

### Entry grammar

| Entry                   | Claims                                         |
| ----------------------- | ---------------------------------------------- |
| `/dashboard/settings`   | That route, and nothing under it.              |
| `/dashboard/settings/*` | Everything under it, and not the route itself. |
| both                    | The whole branch.                              |

### A document request, in order

1. `GET /some/path` reaches the Node server (`deploy/server/index.js`).
2. `/healthz` and `/runtimeconfig.js` answer first — see **Configuration**.
3. `express-static-gzip` serves it if a file on disk matches. Directory indexes
   are off in both layers, so `/` falls through instead of resolving to
   `index.html`.
4. The catch-all asks `isReactOwned(req.path)`:
   - `true` → `index.html`, the React document. TanStack Router resolves it.
   - `false` → `ember.html`, the Ember document. Ember's router resolves it.

### Navigation inside an app

A client-side transition never asks the server, so each app checks the list
itself and turns a transition it does not own into a document load.

| Direction     | Where                                  | How                                                                             |
| ------------- | -------------------------------------- | ------------------------------------------------------------------------------- |
| React → Ember | `apps/dashboard/src/routes/__root.tsx` | `startEmberHandover()` → `redirect({ reloadDocument: true })`                   |
| Ember → React | `apps/irene/app/routes/application.ts` | `startReactHandover()` → `transition.abort()` + `this.window.location.assign()` |

Both call `rememberAttempt(key, pathname)` from
`packages/ember-bridge/src/redirect-loop-guard.ts` first, under one
sessionStorage key per direction and a 5 second window. Without it, two apps
that disagreed about a URL would hand it back and forth and the browser would
reload without end.

### The modules, and who reads them

| Module                                    | Holds                                                  |
| ----------------------------------------- | ------------------------------------------------------ |
| `@irene/ember-bridge/migrated-routes`     | the list, and the React→Ember path aliases. Data only. |
| `@irene/ember-bridge/match`               | `isReactOwned`, `ownsPath`, `findEmberPath`.           |
| `@irene/ember-bridge/redirect-loop-guard` | `rememberAttempt`, shared by both handovers.           |
| `@irene/ember-bridge/handover`            | React's side: hand a URL to Ember.                     |
| `@irene/ember-bridge/proxy`               | the dev server's proxy entries.                        |

Two consumers cannot import that TypeScript: the Node server runs outside the
pnpm workspace, and an import from Ember would inline the package into Ember's
own bundle. So the same source is emitted once as UMD:

```
pnpm --filter @irene/ember-bridge build   →   dist/migrated-routes.cjs
```

| Consumer        | Reads                                                                          | Put there by             |
| --------------- | ------------------------------------------------------------------------------ | ------------------------ |
| React app       | the source                                                                     | its own build            |
| Vite dev server | the source                                                                     | its own config           |
| Ember app       | `/assets/embed/migrated-routes.js`, as the `window.ireneMigratedRoutes` global | `pnpm build:embed`       |
| Deployed server | `./migrated-routes.cjs`, beside `index.js`                                     | `deploy/build-bundle.ts` |

---

## Embedding a React component in an Ember page

The other pathway. Here the route stays Ember's and one element on the page is
rendered by React — no router, no navigation, no change of URL.

```hbs
<ReactComponent @name='ProjectsPage' @props={{this.props}} />
```

1. `apps/irene/app/modifiers/react-component.ts` appends an empty mount node
   beside Ember's own loading block.
2. `apps/irene/app/utils/load-embed-script.ts` injects
   `<script type="module" src="/assets/embed/embed.js">`, once per document.
3. That bundle assigns `globalThis.__ireneEmbed`. The modifier calls
   `mountIreneComponent(node, { name, props, config, version, onReady })`.
4. `createRoot(node).render(...)` draws
   `EmbedProviders → ScreenContext → Suspense → ReadySignal → the page`.
5. `ReadySignal` calls `onReady` once Suspense resolves; the modifier removes
   Ember's loading block, so one skeleton spans the chunk fetch and the data
   fetch.
6. Ember keeps the returned handle: `update(props)` on every re-render,
   `destroy()` one macrotask after teardown.

`embed.js`, `style.css` and `migrated-routes.js` are built by
`apps/dashboard/vite.embed.config.ts` and copied into
`apps/irene/public/assets/embed/`, so Ember requests them as same-origin assets
of its own.

---

## Migrating a screen

1. Build the React page under `apps/dashboard/src/routes`.
2. Add its path to `REACT_OWNED_PATHS` in
   `packages/ember-bridge/src/migrated-routes.ts` — one addition is the whole
   switch. The dev proxy stops forwarding it, both handovers start claiming it,
   and the deployed server starts answering it with the React document.
3. If Ember spells the URL differently, add the pair to
   `EMBER_PATH_BY_REACT_PATH` so a handover in the other direction lands.
4. `pnpm build:embed` if an Ember page embeds the screen rather than taking the
   whole route.

Edit the list on the migration branch, never on `develop`: `develop` keeps the
setup and serves every URL from Ember. `.claude/skills/serve-a-migrated-page`
has the long form, including which case needs no list entry at all.

---

## Configuration

Fourteen keys, read by both apps, resolved in three tiers:

1. **injected** — `/runtimeconfig.js`, rendered by the server from the container
   environment at request time. Wins, so an operator can override a released
   value without a rebuild.
2. **build** — `__BUILD_CONFIG__`, frozen into the React bundle by
   `buildConfigDefine`. In the embed build it stays open, so the Ember host can
   pass its own resolved values in as `config`.
3. **fallback** — `DEFAULTS` in `packages/config/src/index.ts`, and the matching
   map in `apps/irene/config/environment.js`.

`IRENE_API_HOST`, `IRENE_SHOW_LICENSE`, `IRENE_ENABLE_PENDO`,
`IRENE_ENABLE_MARKETPLACE`, `IRENE_POSTHOG_API_KEY`, `IRENE_POSTHOG_API_HOST`,
`IRENE_JIRA_SECURITY_INSTALL_URL`, `ENTERPRISE`, `WHITELABEL_ENABLED`,
`WHITELABEL_NAME`, `WHITELABEL_LOGO`, `WHITELABEL_THEME`, `WHITELABEL_FAVICON`,
`IRENE_MERCER_DOWNLOAD_URL`.

`WHITELABEL_FAVICON` has no fallback in either app on purpose: an unset key is
what lets a backend-supplied favicon take precedence.

**Adding a key** means four edits, and `packages/config/src/parity.test.ts`
fails until the first three agree:

| File                                    | What to add                                                |
| --------------------------------------- | ---------------------------------------------------------- |
| `packages/config/src/index.ts`          | the key in `CONFIG_KEYS`, its fallback in `DEFAULTS`       |
| `apps/irene/config/environment.js`      | the same two, in `possibleENVS` and `defaults`             |
| `deploy/server/runtime-config-keys.cjs` | the key, so the server re-serves it                        |
| `turbo.json`                            | the key in `globalEnv`, so the React build's cache sees it |

The deployment chart needs it too — values, configmap and the env helper.

---

## Development

```bash
pnpm install                 # the workspace
npm --prefix apps/irene ci   # the vendored Ember app
pnpm start                   # both apps, one port
```

`pnpm start` runs three processes: Vite on **4200**, the Ember dev server on
**4210**, and a watch build of the embed bundle. Vite is the one you open —
its proxy forwards Ember's assets (`/assets`, `/fonts`, `/images`,
`/ak-icons.json`, live-reload) and, for anything that asks for HTML, every path
the list does not claim. Both apps therefore answer on one port in development,
as they do behind one domain once deployed.

`pnpm start` points at `http://localhost:8000`; `pnpm startstaging` and
`pnpm startprod` point at the hosted APIs.

**Restart `pnpm start` after editing `apps/dashboard/vite.embed.config.ts`.**
The watcher loads that config once. A stale watcher keeps staging the old file
set into `apps/irene/public/assets/embed/`, and the symptom is an Ember→React
handover that silently never fires, because the Ember app cannot load the list.

---

## Build and deploy

```bash
pnpm build:all      # workspace build, then the embed bundle, then the Ember app
pnpm build:bundle   # merge both dists, add the server → ./bundle
pnpm serve:bundle   # run it on 4200
```

`deploy/build-bundle.ts` merges the two dists into one directory, renames
Ember's `index.html` to `ember.html`, drops the files the bundle has no use for,
copies `migrated-routes.cjs` in beside the server, and copies
`deploy/server/` over it. `deploy/Dockerfile` runs the same script, so what CI
produces is what `pnpm build:bundle` produces.

The image serves `/healthz`, which checks both documents are present — a probe
against `/` cannot fail, since the catch-all answers every path.

| Workflow                 | Does                                                                                                                                            |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `publish_staging.yaml`   | builds and pushes `<branch>_<sha>` to ghcr                                                                                                      |
| `deploy_production.yaml` | on every push to `master`: builds that commit and `helm upgrade`s the `irene-react` namespace. By hand it can also deploy a tag already in ghcr |
| `tests.yaml`             | lint, type-check, four React partitions, coverage, Ember build                                                                                  |

---

## Checks

```bash
pnpm lint           # eslint, stylelint and types
pnpm lint:types     # turbo type-check, then tsc -p deploy
pnpm test:unit      # vitest across the workspace packages
pnpm test:partition # the dashboard's suite, partitioned
```

Ember tests run from `apps/irene` with `npm test`.

`.claude/skills/` holds the long-form procedures: `serve-a-migrated-page`,
`review-react-migration` and `update-vendored-irene`, the last of which lists
every file this repo owns inside the vendored app.
