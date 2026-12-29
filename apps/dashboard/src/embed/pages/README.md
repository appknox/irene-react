# The projects module, embedded in the Ember host

Two screens, and both of them exist only because irene still serves the
addresses:

| Folder              | What it declares                                                    |
| ------------------- | ------------------------------------------------------------------- |
| `project-list/`     | The listing at `/dashboard/projects` — one page, no tabs            |
| `project-settings/` | The settings screen — its four tabs and the two DAST scenario pages |

The pages they render live in `features/projects/`. Nothing in that folder
imports these two.

For how the mounting works, read [`../README.md`](../README.md). This file is
about the handover that ends it. Each screen's folder holds what is particular
to that screen: its irene baseline, its deliberate differences, and what comes
out with it.

## Handing VAPT to the React server

**The trigger is every page in the VAPT module being migrated** — not these two
screens alone. Until then the embed stays, because a React address beside an
Ember address in the same product means a handover, and a handover is a document
load on every navigation between them. A reader moving from the listing to a
file would pay for one on every click.

These are the steps that move VAPT onto the React server and take this module's
connection to the irene sub-app out with it. The handover first, so irene has
stopped rendering these routes before anything on the React side is removed.

### 1. The React server takes VAPT's addresses

An embedded screen is deliberately **not** in `REACT_OWNED_PATHS`, because the
address is still Ember's. Listing it is the handover, and it is one edit to
`packages/ember-bridge/src/migrated-routes.ts` covering the whole module. These
two screens are three of its entries:

```ts
export const REACT_OWNED_PATHS: readonly string[] = [
  /* …every other VAPT branch… */
  '/dashboard/projects',
  '/dashboard/project',
  '/dashboard/project/*',
];
```

`/dashboard/project/*` is the whole project branch, settings and scenarios with
it, which is only right once the file and analysis pages under the same branch
are migrated too. `EMBER_PATH_BY_REACT_PATH` needs no entry — irene spells these
addresses the same way.

From here the file routes serve them, the embed declarations are dead, and
steps 2 to 5 clear what is left.

### 2. Nothing is deleted in `apps/irene`

The switch is enough. The server serves these addresses with the React document,
and `startReactHandover` aborts any Ember transition into them, so irene's
routes for them never render again:

- `templates/authenticated/dashboard/projects.hbs` and the six settings
  templates — the `<ReactComponent>` mounts
- `components/project-list/react-list/` and
  `components/project-settings/react-settings/` — the placeholders the host
  keeps up, with their skeleton subcomponents
- the routes and controllers behind them

All of it stays. `apps/irene` is a vendored copy of a release, kept
byte-comparable with upstream so `update-vendored-irene` keeps working; deleting
routes out of it would make every later sync a merge. The whole app goes in one
step, once **every** module is migrated — not when VAPT's switch is thrown.

The mounting layer — `utils/react-embed.ts`, `modifiers/react-component.ts`,
`components/react-component/` — goes with it, for the same reason.

### 3. Unregister the screens

In [`./index.ts`](./index.ts), drop the `ProjectList` and `ProjectSettings`
entries from `EMBEDDABLE_PAGES`. `PAGE_SKELETONS` needs no change — neither
screen registers one there, because irene draws both placeholders itself.

Only after step 1 is deployed. irene's seven templates still name these screens,
and `mountIreneComponent` throws on a name it does not know, so unregistering
them while any build can still reach those routes turns a working page into an
error.

### 4. Delete the two folders

`project-list/`, `project-settings/` and their tests. The screen declarations,
`hostRouteOf` and the crumb registrations go with them.

What replaces them is route files under `routes/_authenticated/dashboard/`, one
per page each screen declared, rendering the same page components. Each carries
`staticData.pageTitle`, which irene's `{{page-title}}` sets while the screens are
embedded, and `staticData.breadcrumb` in place of what
`registerCrumbDeclaration` and `registerCrumbAddressResolver` do here. The
scenario params can be named `scenarioId` rather than `$id` once the app's own
route tree carries the name.

### 5. Unwind what the embed forced on the feature

These are the only places the embed shaped the module's own code, and they are
the easy ones to miss:

- `project-list/index.tsx`, `project-actions-menu.tsx`, `project-card.tsx` and
  `knoxiq-card/index.tsx` reach a file, an upload page or a comparison through
  `openThroughHost` and `requestHostNavigation`, because those addresses are
  the host's. Once React owns them they are an ordinary `<Link to>` and
  `navigate`.
- `project-settings/components/settings-header.tsx` opens a tab outside
  `DRAWN_PROJECT_SETTINGS_TABS` the same way, as does
  `integrations/components/org-settings-link.tsx` and `integrations/index.tsx`
  for the organization's integrations page, and
  `general/components/teams-table.tsx` for a team.
- `project-list/index.tsx` guards its skeleton with `hostDrawsTheWait()`. With
  no host holding a placeholder the guard is always false, so it returns its
  skeleton unconditionally and the `@/embed/screen-wait` import goes —
  `useHoldScreenWhile` with it.
- `features/projects/pages/project-settings/utils/navigation.ts` exists to map
  each tab onto the host's route name. What survives is the paths; the route
  names and `getSiblingRoutes` are the host's bookkeeping.

### 6. Verify

```sh
grep -rn "ProjectList\|ProjectSettings" apps/dashboard/src/embed
grep -rn "ReactComponent" apps/irene/app/templates
pnpm --filter @irene/dashboard test
pnpm --filter @irene/dashboard type-check
```

The first command returning nothing is the signal this module is fully out of
the embed layer. The second still finds irene's mounts, and should — they stay
in the vendored app, unreachable, until every module is migrated.

Retiring `apps/irene`, the mounting layer, `packages/ember-bridge` and the
two-document server is one later step, taken when no product has an Ember route
left. [`../README.md`](../README.md) lists what the mounting layer is made of.
