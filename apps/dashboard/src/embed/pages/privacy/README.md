# The privacy module, embedded in the Ember host

Three files, and all of them exist only because irene still owns the address:

| File             | What it does                                                                     |
| ---------------- | -------------------------------------------------------------------------------- |
| `index.tsx`      | Declares the screen — its base path, its two pages, and the push-or-replace rule |
| `pages.tsx`      | Reads the app id, the tab and the filters off the screen's own router            |
| `index.test.tsx` | Mounts the screen the way the host does and asserts it draws                     |

The pages they render — `PrivacyAppListPage` and `PrivacyAppDetailsPage` — live in
`features/dashboard/pages/privacy-module/` and take plain props. Nothing in that
folder imports this one.

For how the mounting works, read [`../../README.md`](../../README.md). This file
is only about taking it down.

## Removing the embed after the migration

When irene no longer serves `/dashboard/privacy-module`, the embed for this module
comes out in this order. Step 1 first, so nothing is loading the bundle while the
rest is deleted.

### 1. Ember stops mounting React

Delete, in `apps/irene/app/`:

- `components/privacy-module/react-app-list/` and `react-app-details/`
- `components/privacy-module/embed-skeleton/` — the placeholders the host keeps up
- `templates/authenticated/dashboard/privacy-module.hbs`'s `<ReactComponent @name='PrivacyUpselling'>`

Then delete the module's Ember routes and templates under
`routes/authenticated/dashboard/privacy-module/` and
`templates/authenticated/dashboard/privacy-module/`.

An embedded screen is deliberately **not** in `REACT_OWNED_PATHS`, because the
address is still Ember's. Taking the embed out is what makes React own it, so this
is the step that adds `/dashboard/privacy-module` to
`packages/ember-bridge/src/migrated-routes.ts` — the proxy then hands the address
over instead of irene serving a route for it.

The host-wide mounting layer — `utils/react-embed.ts`, `modifiers/react-component.ts`,
`components/react-component/` — stays until the **last** embedded module goes.

### 2. Unregister the screen

In `../index.ts`, drop the `PrivacyAppList`, `PrivacyAppDetails` and
`PrivacyUpselling` entries from `EMBEDDABLE_PAGES`. `PAGE_SKELETONS` needs no
change — this module registers no skeleton there, because irene draws the
placeholder itself in `privacy-module/embed-skeleton/`.

### 3. Delete this folder

All three files. Nothing else in `apps/dashboard/src` imports them.

### 4. Unwind what the embed forced on the feature

These are the only places the embed shaped the module's own code, and they are the
easy ones to miss:

- `features/dashboard/pages/privacy-module/contexts/navigation-context.ts` exists
  because the embedded screen had no router to reach for. With one host left,
  `components/app-list-table.tsx` can call `useNavigate` directly and the context
  goes.
- `PrivacyAppListPage`'s `params`, `onParamsChange` and `openApp`, and
  `PrivacyAppDetailsPage`'s `tab` and `onTabChange`, are props so that two hosts
  can supply them differently. One host means the pages can read the router
  themselves.
- `route-screen.tsx` in the module root and in `app-details/` can be folded into
  their route files in `routes/_authenticated/dashboard/`, since there is no
  second host to keep the pages generic for.

### 5. Verify

```sh
grep -rn "PrivacyAppList\|PrivacyAppDetails\|PrivacyUpselling" apps/irene apps/dashboard/src/embed
pnpm --filter @irene/dashboard test
pnpm --filter @irene/dashboard type-check
```

The first command returning nothing is the signal this module is fully out. If
it was the last embedded module, `../../README.md` lists what goes with the
mounting layer itself.
