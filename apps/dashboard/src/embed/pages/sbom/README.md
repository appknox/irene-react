# The SBOM pages, embedded in the Ember host

These files exist only because irene still owns the address:

| File                  | What it does                                                                       |
| --------------------- | ---------------------------------------------------------------------------------- |
| `index.tsx`           | Declares the screen: its base path, its pages and the push-or-replace rule         |
| `component-routes.ts` | The component details' own branch, which needs a loader                            |
| `pages.tsx`           | Reads the filters off the screen's own router and supplies the embedded navigation |
| `host-crossing.ts`    | Hands every move from one of irene's SBOM routes to another back to irene          |
| `in-place-moves.ts`   | The moves about one component that stay on the screen, and their address           |
| `mount-path.ts`       | Where irene mounted the screen, which is where it still believes it is             |
| `*.test.tsx`          | Mount the screen the way the host does; `component-moves` under a stand-in router  |

The apps list, an app's past analyses, a scan's details and a component's details are here so
far. Component insights, the inventory and the upselling are still Ember's; they join in Task 15.

The pages it renders, `SbomAppsPage`, `SbomAppScansPage`, `SbomScanDetailsPage` and
`SbomComponentDetailsPage`, live in `features/sbom/pages/` and take plain props. Nothing in
those folders imports this one.

## How a reader moves between pages

irene's router does not hear of a page React opens in place, so while some SBOM pages are
Ember, a move between pages is always irene's to make:

- A page this screen holds (apps, past analyses, scan, component details) is opened by the
  screen's own router, whether by a crumb, a link or `open()`. Its `beforeLoad` starts with
  `handOverCrossing`: a pathname other than the address's goes to `requestHostNavigation`,
  and the load never settles, so nothing is drawn or written before irene takes the screen
  down. irene may abandon the transition; the next navigation replaces the waiting one.
- A page the address already names (first mount, Back, Forward), and a screen with no host,
  open in place.
- Every other target (insights, inventory, a file) goes to
  `requestHostNavigation` straight away.

### Moves about one component

irene keeps one mount for a component and the parent it is opened under, whichever tab is open,
and it drops a request for the page it believes it is on. So three moves of the same component
are the screen's own (`claimMove`), and irene does not hear of them:

- to the other tab, which pushes;
- to parent `0` from a parent the component does not have, which replaces. irene could only
  push it, and Back would return to the bad address;
- back to the component and parent irene mounted (`MountPathContext`), which pushes. After the
  replacement irene still believes it is there, so asking it would do nothing.

A pushed move to any other parent goes through irene. `open()` decides, since it is told whether
the move replaces; a `beforeLoad` sees the new location but not that. The address is written
before the router navigates, so `handOverCrossing` finds the page already named, as after Back.
The entry's `state.path` is written with it: Ember writes no address its state already names.

Back to an entry from before the last tab change, after a replaced parent, is a move to another
parent for irene, so the page is mounted and read again there.

### Pages irene still draws

Back or Forward to a component's insights or the inventory also reaches a screen that is still up.
`index.tsx` declares a page that draws nothing for `components/*` and hands the inventory
over, so neither falls into the screen's redirect to the apps list. Each new Ember page under
`/dashboard/sbom` needs the same until it is React.

irene mounts the screen again when the scan or app changes on the same route: its templates
key `<ReactComponent>` by the record's id, and by the parent's too on a component. The scan
details controller reads the view back from the address when its route is left
(`resetController`), and the component details and past analyses routes record it in the trail
(`SbomTrailRoute`), so the scan's crumb returns to the view the reader had. An insights step is
recorded with its vulnerability in the same way. Left by Back or Forward, the address is already
another page's, so the controller keeps what irene set on entry.

For how the mounting works, read [`../../README.md`](../../README.md). This file is
only about taking it down.

## Removing the embed after the migration

When irene no longer serves `/dashboard/sbom`, the embed comes out in this order.
Step 1 first, so nothing is loading the bundle while the rest is deleted.

### 1. Ember stops mounting React

Delete, in `apps/irene/app/`:

- `components/sbom/embed-skeleton/` — the placeholders the host keeps up
- `<ReactComponent @name='Sbom'>` from `templates/authenticated/dashboard/sbom/apps.hbs`,
  `app-scans.hbs`, `scan-details.hbs` and `component-details.hbs`, then the module's Ember
  routes, controllers and templates under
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

Insights, inventory and upselling join the screen. Then no SBOM page is
Ember's, and moving between pages can be the screen's own push again:

- `host-crossing.ts` and its `beforeLoad` calls go, with `in-place-moves.ts`, `mount-path.ts`
  and `tests/sbom-embed-host.tsx`, as do the placeholder `components/*` page and
  `handedOverPaths`, once real pages hold those addresses.
- irene's app-scans, scan details and component details routes, controllers, templates, the
  keyed mounts, `utils/sbom-scan-details-view.ts`, `utils/sbom-trail-route.ts`, the service's
  `recordStepAddresses` and the Ember scan details components go. What the host has to keep of
  the trail and the page titles then comes from the React pages.
- Of irene's `components/sbom/component-details`, `index`, `overview` and the vulnerabilities
  list (`vulnerabilities/index` and its cells) are drawn by nothing now and can go at once, with
  their tests. `summary`, `vulnerabilities/detail-wrapper` and `skeleton-loader` stay until
  insights is React: that page and the mounts use them. Their tests stay with them, those under
  `tests/integration/components/sbom/component-details/vulnerabilities/detail-wrapper` included.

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
