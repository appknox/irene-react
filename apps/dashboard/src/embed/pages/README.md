# The organization module, embedded in the Ember host

Two files, and both of them exist only because irene still serves the addresses:

| File                        | What it does                                                                        |
| --------------------------- | ----------------------------------------------------------------------------------- |
| `organization.tsx`          | Declares the organization screen — its base path, its three panes, the opening pane |
| `organization-settings.tsx` | Declares the settings screen — its tabs, ServiceNow, and the two account pages      |

The pages they render live in `features/organization/`. Nothing in that folder
imports these two, and the same pages are already declared as file routes under
`routes/_authenticated/dashboard/organization*`.

For how the mounting works, read [`../README.md`](../README.md). This file is
about the handover that ends it. A module that keeps a folder of its own under
`pages/` keeps its own notes there.

## Why this module is embedded and storeknox is not

Storeknox was migrated as a whole: every one of its pages is a file route, the
React server serves `/dashboard/storeknox/*`, and irene renders none of it. No
embed was ever needed.

VAPT is too large to move in one branch, so it migrates page by page, and a page
that is finished has to render inside irene's route until its neighbours are
finished too. The embed is what makes that possible. It is temporary scaffolding
with one end state: VAPT handed over the same way storeknox was.

## Handing VAPT over

**The trigger is every page in the VAPT module being migrated** — not the
organization module alone, which is finished already. Until then the embed
stays, because a React address beside an Ember address in the same product means
a handover, and a handover is a document load on every navigation between them.

What follows is the change that removes this repo's connection to the irene
sub-app for VAPT, in order. The handover first, so irene has stopped rendering
these routes before anything on the React side is removed.

### 1. The React server takes VAPT's addresses

An embedded screen is deliberately **not** in `REACT_OWNED_PATHS`, because the
address is still Ember's. Listing it is the handover, and it is one edit to
`packages/ember-bridge/src/migrated-routes.ts` covering the whole module — this
module's branch is two of its entries:

```ts
export const REACT_OWNED_PATHS: readonly string[] = [
  /* …every other VAPT branch… */
  '/dashboard/organization',
  '/dashboard/organization/*',
];
```

The second entry covers `/dashboard/organization/settings` and everything under
it, including both service account pages. `EMBER_PATH_BY_REACT_PATH` needs no
entry — irene spells these addresses the same way.

From here the file routes serve them, the embed declarations are dead, and
steps 2 to 5 clear what is left.

### 2. Nothing is deleted in `apps/irene`

The switch is enough. The server serves these addresses with the React
document, and `startReactHandover` aborts any Ember transition into them, so
irene's routes for them never render again:

- `templates/authenticated/dashboard/organization.hbs`,
  `organization-settings.hbs`, `service-account-create.hbs` and
  `service-account-details.hbs` — the four `<ReactComponent>` mounts
- `components/organization/embed-skeleton/` — the placeholders the host kept up
- `routes/authenticated/dashboard/organization*`, `service-account-create.ts`,
  `service-account-details.ts` and their entries in `app/router.ts`

All of it stays. `apps/irene` is a vendored copy of a release, kept
byte-comparable with upstream so `update-vendored-irene` keeps working; deleting
routes out of it would make every later sync a merge. The whole app goes in one
step, once **every** module is migrated — not when VAPT's switch is thrown.

The mounting layer — `utils/react-embed.ts`, `modifiers/react-component.ts`,
`components/react-component/` — goes with it, for the same reason.

### 3. Unregister the screens

In `./index.ts`, drop the `Organization` and `OrganizationSettings` entries from
`EMBEDDABLE_PAGES`. `PAGE_SKELETONS` needs no change — this module registers no
skeleton there, because irene draws the placeholders itself in
`organization/embed-skeleton/`.

Only after step 1 is deployed. irene's four templates still name these screens,
and `mountIreneComponent` throws on a name it does not know, so unregistering
them while any build can still reach those routes turns a working page into an
error.

### 4. Delete the two files

`organization.tsx`, `organization-settings.tsx` and their tests. The route trees,
`hostRouteOf`, `drawsAddress` and `openingPage` go with them; the file routes
under `routes/_authenticated/dashboard/` already declare the same pages.

### 5. Unwind what the embed forced on the feature

These are the only places the embed shaped the module's own code, and they are
the easy ones to miss:

- `layout/organization.tsx` opens the settings through
  `openThroughHost(ORGANIZATION_SETTINGS_TABS.settings)` because the settings
  are a route of the host's, not of this screen's router. Once React owns that
  address it is an ordinary `<Link to>`.
- `pages/service-account/create.tsx`, `pages/service-account/details.tsx` and
  `pages/service-now/index.tsx` guard their skeleton with `hostDrawsTheWait()`.
  With no host holding a placeholder the guard is always false, so each returns
  its skeleton unconditionally and the `@/embed/screen-wait` import goes —
  `useHoldScreenWhile` with it.
- `pages/service-account/details.tsx` takes `serviceAccountId` as a prop so the
  embed could read it off its own router. The route file can pass the param
  straight through, or the page can read it itself.

### 6. Verify

```sh
grep -rn "Organization\b" apps/dashboard/src/embed
grep -rn "ReactComponent" apps/irene/app/templates
pnpm --filter @irene/dashboard test
pnpm --filter @irene/dashboard type-check
```

The first command returning nothing is the signal this module is fully out of
the embed layer. The second still finds irene's four mounts, and should — they
stay in the vendored app, unreachable, until every module is migrated.

Retiring `apps/irene`, the mounting layer, `packages/ember-bridge` and the
two-document server is one later step, taken when no product has an Ember route
left. [`../README.md`](../README.md) lists what the mounting layer is made of.
