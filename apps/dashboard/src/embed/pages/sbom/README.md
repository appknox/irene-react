# The SBOM pages, embedded in the Ember host

Three files, and all of them exist only because irene still owns the address:

| File             | What it does                                                                       |
| ---------------- | ---------------------------------------------------------------------------------- |
| `index.tsx`      | Declares the screen: its base path, its pages and the push-or-replace rule         |
| `pages.tsx`      | Reads the filters off the screen's own router and supplies the embedded navigation |
| `index.test.tsx` | Mounts the screen the way the host does and asserts it draws                       |

The apps list and an app's past analyses are here so far. The other SBOM pages join
this screen in Task 15, once the pages they draw are built; until then they stay Ember's.

The pages it renders, `SbomAppsPage` and `SbomAppScansPage`, live in
`features/sbom/pages/` and take plain props. Nothing in those folders imports this one.

## How a row reaches a page this screen does not hold

`SbomNavigationProvider` is given an embedded implementation in `pages.tsx`. Opening
the apps list moves the screen's own router. Every other target (past analyses, scan details, component pages, inventory, a file) goes to `requestHostNavigation`, which
asks irene to `transitionTo` the address. Ember then renders its own page for it,
and Back returns to the page it was opened from. The links stay real anchors, so a modifier-click
opens a tab.

For how the mounting works, read [`../../README.md`](../../README.md). This file is
only about taking it down.

## Removing the embed after the migration

When irene no longer serves `/dashboard/sbom`, the embed comes out in this order.
Step 1 first, so nothing is loading the bundle while the rest is deleted.

### 1. Ember stops mounting React

Delete, in `apps/irene/app/`:

- `components/sbom/embed-skeleton/` — the placeholders the host keeps up
- `<ReactComponent @name='Sbom'>` from `templates/authenticated/dashboard/sbom/apps.hbs`
  and `app-scans.hbs`, then the module's Ember routes, controllers and templates under
  `routes|controllers|templates/authenticated/dashboard/sbom/`

An embedded screen is deliberately **not** in `REACT_OWNED_PATHS`, because the address
is still Ember's. Taking the embed out is what makes React own it, so this is the step
that adds `/dashboard/sbom` to `packages/ember-bridge/src/migrated-routes.ts`.

The host-wide mounting layer (`utils/react-embed.ts`, `modifiers/react-component.ts`,
`components/react-component/`) stays until the **last** embedded module goes.

### 2. Unregister the screen

In `../index.ts`, drop the `Sbom` entry from `EMBEDDABLE_PAGES`.

### 3. Delete this folder

All three files. Nothing else in `apps/dashboard/src` imports them.

### What Task 15 changes

Past analyses is handed to the host for now, so irene's router records its own trail
for scan details. Once scan details is React, `appScans` moves the screen's own router
(a push) like the apps list, and irene's app-scans route, its model and controller go.

### 4. Unwind what the embed forced on the feature

- `features/sbom/contexts/navigation-context.ts` exists because two hosts answer
  links differently. With one host, pages can call the router directly and the
  context, `hooks/use-router-sbom-navigation.ts` and `utils/paths.ts` go.
- `SbomAppsPage`'s `params` and `onParamsChange` are props so that two hosts can
  supply them differently; one host means the page can read the router itself, and
  `route-screens.tsx` folds into its route file.

### 5. Verify

```sh
grep -rn "ReactComponent @name='Sbom'" apps/irene
pnpm --filter @irene/dashboard test
pnpm --filter @irene/dashboard type-check
```
