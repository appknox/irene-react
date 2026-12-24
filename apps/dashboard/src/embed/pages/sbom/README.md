# The SBOM pages, embedded in the Ember host

These files exist only because irene still owns the address:

| File               | What it does                                                                       |
| ------------------ | ---------------------------------------------------------------------------------- |
| `index.tsx`        | Declares the screen: its base path, its pages and the push-or-replace rule         |
| `pages.tsx`        | Reads the filters off the screen's own router and supplies the embedded navigation |
| `host-crossing.ts` | Hands every move from one of irene's SBOM routes to another back to irene          |
| `*.test.tsx`       | Mount the screen the way the host does                                             |

The apps list, an app's past analyses and a scan's details are here so far. Component pages,
component insights, the inventory and the upselling are still Ember's; they join in Task 15.

The pages it renders, `SbomAppsPage`, `SbomAppScansPage` and `SbomScanDetailsPage`, live in
`features/sbom/pages/` and take plain props. Nothing in those folders imports this one.

## How a reader moves between pages

irene's router does not hear of a page React opens in place, so while some SBOM pages are
Ember, a move between pages is always irene's to make:

- A page this screen holds (apps, past analyses, scan details) is opened by the screen's own
  router, whether by a crumb, a link or `open()`. Its `beforeLoad` starts with
  `handOverCrossing`: a pathname other than the address's goes to `requestHostNavigation`,
  and the load never settles, so nothing is drawn or written before irene takes the screen
  down. irene may abandon the transition; the next navigation replaces the waiting one.
- A page the address already names (first mount, Back, Forward), and a screen with no host,
  open in place.
- Every other target (component pages, insights, inventory, a file) goes to
  `requestHostNavigation` straight away.

Back or Forward to a component page or the inventory also reaches a screen that is still up.
`index.tsx` declares a page that draws nothing for `components/*` and hands the inventory
over, so neither falls into the screen's redirect to the apps list. Each new Ember page under
`/dashboard/sbom` needs the same until it is React.

irene mounts the screen again when the scan or app changes on the same route: its templates
key `<ReactComponent>` by the record's id. The scan details controller reads the view back
from the address when its route is left (`resetController`), so component pages link back to
the view the reader had. Left by Back or Forward, the address is already another page's, so
the controller keeps what irene set on entry.

For how the mounting works, read [`../../README.md`](../../README.md). This file is
only about taking it down.

## Removing the embed after the migration

When irene no longer serves `/dashboard/sbom`, the embed comes out in this order.
Step 1 first, so nothing is loading the bundle while the rest is deleted.

### 1. Ember stops mounting React

Delete, in `apps/irene/app/`:

- `components/sbom/embed-skeleton/` — the placeholders the host keeps up
- `<ReactComponent @name='Sbom'>` from `templates/authenticated/dashboard/sbom/apps.hbs`,
  `app-scans.hbs` and `scan-details.hbs`, then the module's Ember routes, controllers and templates under
  `routes|controllers|templates/authenticated/dashboard/sbom/`

An embedded screen is deliberately **not** in `REACT_OWNED_PATHS`, because the address
is still Ember's. Taking the embed out is what makes React own it, so this is the step
that adds `/dashboard/sbom` to `packages/ember-bridge/src/migrated-routes.ts`.

The host-wide mounting layer (`utils/react-embed.ts`, `modifiers/react-component.ts`,
`components/react-component/`) stays until the **last** embedded module goes.

### 2. Unregister the screen

In `../index.ts`, drop the `Sbom` entry from `EMBEDDABLE_PAGES`.

### 3. Delete this folder

Every file in it. Nothing else in `apps/dashboard/src` imports them.

### What Task 15 changes

Component pages, insights, inventory and upselling join the screen. Then no SBOM page is
Ember's, and moving between pages can be the screen's own push again:

- `host-crossing.ts` and its `beforeLoad` calls go, as do the placeholder `components/*`
  page and `handedOverPaths`, once real pages hold those addresses.
- irene's app-scans and scan details routes, controllers, templates, the keyed mounts,
  `utils/sbom-scan-details-view.ts` and the Ember scan details components (still drawn by
  component details today) go. What the host has to keep of the trail and the page titles
  then comes from the React pages.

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
