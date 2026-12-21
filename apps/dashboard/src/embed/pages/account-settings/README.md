# Account settings

Rendered inside irene's `authenticated.dashboard.account-settings` route. The
address stays Ember's, so `/dashboard/settings` is **not** in
`REACT_OWNED_PATHS`.

Five tabs, all served by that one Ember route. `hostRouteOf` is therefore left
at its default, so moving between tabs replaces the address rather than pushing
it and Back leaves the screen instead of stepping through the tabs. The base
path alone has no pane of its own and redirects to `general`.

No tab carries `staticData.pageTitle`, so the browser tab keeps what the host's
`{{page-title 'Settings'}}` set.

## The placeholder

`AccountSettings::LoadingUi` is the block of the host's `<ReactComponent>`, and
the host holds it until the screen reports content. Nothing is registered in
`PAGE_SKELETONS`: a second placeholder beside the host's is two loaders on
screen at once.

`AccountSettingsSkeleton` is the React route's `pendingComponent` and is
unrelated to the embed.

## Taking the embed down

Once irene no longer renders the route:

1. Add `/dashboard/settings` and `/dashboard/settings/*` to `REACT_OWNED_PATHS`.
2. Remove the `AccountSettings` entry from `EMBEDDABLE_PAGES`.
3. Delete this folder, `apps/irene/app/components/account-settings/loading-ui/`
   and the template that mounts it.

The route at `src/routes/_authenticated/dashboard/settings.tsx` already draws
the same tabs, so nothing under `features/account-settings/` changes.
