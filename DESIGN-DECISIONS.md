# Design decisions

Where the React app deliberately differs from irene, and why. Every row needs a
product or design sign-off: QA compares screens against irene, so a difference
nobody has listed reads as a defect.

Anything not listed is a faithful port. Add a row when the difference is made,
not when someone notices it.

## Awaiting sign-off

| Change                                                            | Where                                                   | irene                                                                                                                                      | React                                                                                                                                                                                                                            | Why                                                                                                                                                |
| ----------------------------------------------------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Password fields can be revealed                                   | Every `AkInput` with `type="password"`                  | No reveal control                                                                                                                          | An eye button in the field switches between hidden and visible                                                                                                                                                                   | Passwords are 10 characters minimum and typed twice, which is where typos go unnoticed                                                             |
| OIDC error screen offers a way on                                 | `/dashboard/oidc/redirect`, `/dashboard/oidc/authorize` | Illustration and message, no controls                                                                                                      | "Dashboard Home" and "Login again" buttons, worded for the session                                                                                                                                                               | The screen was a dead end; the only ways on are the client restarting or signing in                                                                |
| Return path travels in the URL                                    | `/login`                                                | The blocked URL is kept in `sessionStorage` as `_lastTransitionInfo`                                                                       | It rides on the URL as `?redirectTo=`, validated as an internal path                                                                                                                                                             | A stored value outlives the sign-in it belongs to and can redirect a later session                                                                 |
| Names are required before sending                                 | `/invite/:token`                                        | First and last name are unvalidated, and the API refuses them empty                                                                        | Both are required before the request is made                                                                                                                                                                                     | The server already requires them, so the old form spent a round trip to say so                                                                     |
| Not-found page says why                                           | Any unmatched URL                                       | Heading and a home button                                                                                                                  | A line saying the link may be broken or the page moved                                                                                                                                                                           | "Cannot be found" alone leaves the reader unsure whether they mistyped or we broke it                                                              |
| Status re-checks on refocus                                       | `/dashboard/status`                                     | Each system is checked once, in the component constructor                                                                                  | Each check runs again when the window is focused                                                                                                                                                                                 | The tab is left open during an outage, reporting what was true when it was opened                                                                  |
| Appknox mark sized as an icon                                     | `/dashboard/home`                                       | The mark fills the logo slot, up to 225x100px                                                                                              | 40x40px; a whitelabel logo keeps the full slot                                                                                                                                                                                   | On an Appknox host the slot is fed the favicon, a square mark that reads as oversized                                                              |
| Outlined buttons are opaque                                       | Every `AkButton` with `variant="outlined"`              | Transparent, except the home page's logout button                                                                                          | All of them carry the page background                                                                                                                                                                                            | A transparent secondary button reads as part of whatever sits behind it                                                                            |
| Disabled buttons show a cursor                                    | Every `AkButton`                                        | `pointer-events: none`, so the cursor is whatever the page behind it has                                                                   | `cursor-not-allowed`, with pointer suppression left only on anchors                                                                                                                                                              | A disabled button that the cursor ignores reads as unresponsive rather than unavailable                                                            |
| Failure card names the status                                     | Any route whose guards or loaders fail                  | No failure card: the error reaches Ember's error route                                                                                     | "Error 500" under the hint, and in the support mail's subject                                                                                                                                                                    | A user reporting a failure had nothing to quote, and support nothing to search for                                                                 |
| Status table has fixed widths                                     | `/dashboard/status`                                     | The table lays itself out                                                                                                                  | System 45%, Status 55%                                                                                                                                                                                                           | An unreachable system carries a hint under its status, so that column needs more room                                                              |
| Mandated 2FA drops the email line                                 | `/login`, second-factor step                            | The mandate notice is always followed by "We've sent a OTP code to your email", whatever the factor is                                     | The mandate notice stands alone; the email or app wording follows the factor                                                                                                                                                     | `forced` and `type` are separate fields, so half of mandated accounts were sent to an empty inbox                                                  |
| Setup requests time out after 30 seconds                          | The dashboard and account setup queries                 | No request carries a timeout, so a server that accepts a connection and never replies holds the loading overlay until the browser gives up | The setup queries abandon a request after 30s and land on the failure card                                                                                                                                                       | A hung request left the app on a spinner with no message, no status and no retry                                                                   |
| Loading screen says when a wait runs long                         | The boot overlay and every route's pending screen       | The loading screen shows an illustration and a bar, and says nothing however long it runs                                                  | After ten seconds it adds a line, changing at 25s and 40s: "Still getting everything on your dashboard ready...", "Almost there, thanks for bearing with us a moment...", "Hang tight, we are nearly finished getting you in..." | A bar that has been creeping for half a minute reads as broken. The lines reassure rather than explain, since the delay is not the reader's to fix |
| Even margins on the side bar logo                                 | The dashboard side navigation                           | `3em auto 1em` expanded, `0.5em auto 1em` collapsed                                                                                        | 14px above and below at either width                                                                                                                                                                                             | The logo read as sitting high in its band, and the two widths pushed the items down by different amounts                                           |
| Buttons load in every variant                                     | Every `AkButton` with `loading`                         | `loading` applies to `filled` only; on `outlined` and `text` it does nothing, not even disable the button                                  | Every variant shows the spinner, disables and sets `aria-busy`                                                                                                                                                                   | A flag that silently does nothing is a trap; the caller has no way to know the button never became busy                                            |
| A loading button keeps its right icon                             | Every `AkButton` with `rightIcon`                       | The spinner replaces the left icon and the right icon is hidden                                                                            | The spinner replaces the left icon; the right icon stays                                                                                                                                                                         | The row's width jumps when the trailing mark disappears mid-action                                                                                 |
| Chips sit closer to their icon                                    | Every `AkChip` with `icon`                              | `0.5em` on the icon and on the label, so 7px between them                                                                                  | 2px between the icon and the label; the outer inset is unchanged                                                                                                                                                                 | The label read as detached from the mark it belongs to                                                                                             |
| Reporting opens on its first page                                 | `/dashboard/reports`                                    | An index route renders the reporting landing page                                                                                          | Redirects to `/dashboard/reports/generate`                                                                                                                                                                                       | Reporting's landing page is unbuilt, and every report starts on the generate page                                                                  |
| Security dashboard has a side navigation                          | `/security/*`                                           | A bar carrying three tabs, and no navigation beside the page                                                                               | The shared side navigation with its own three items, and the product switcher in it                                                                                                                                              | The product was the only one reached without the navigation every other product has, so leaving it put the switcher out of reach from inside it    |
| One navigation width for every product                            | Every product layout                                    | Reporting stores `reportSidebarState`; every other product shares `sidebarState`, so reporting collapses on its own                        | One `irene:sidebar-state` for all of them, so collapsing in any product collapses them all                                                                                                                                       | The width is a reading preference, not a property of a product; irene's split means the same person sets it twice                                  |
| Offensive security spaces its navigation like every other product | `/dashboard/offensive-security`                         | `@isOffsec` puts `offsec-sidenav` on the aside, which zeroes the item list's top margin                                                    | The same gap below the switcher that every other product's navigation has                                                                                                                                                        | The product has one item today; spacing it differently makes it read as a different navigation rather than the same one with less in it            |

## Accepted

Nothing yet. Move a row here with the date and who signed it off.

## Known gaps, not decisions

Nothing here is a deliberate departure. They are listed so QA does not raise
them: most are unbuilt work, and one is an inconsistency of irene's own that the
port carries.

| Gap                                                                  | Where                                                                            | Note                                                                                                                                                                                                                                                                                                                     |
| -------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `LOGOUT_EVENT` is not tracked                                        | `useLogout`                                                                      | irene sends it to PostHog. Analytics is Week 5 work                                                                                                                                                                                                                                                                      |
| PostHog is not registered on boot                                    | `setupUserAndOrgContext`                                                         | The last of irene's seven ordered `afterModel()` steps; the other six are built                                                                                                                                                                                                                                          |
| Pendo is built but unverified                                        | `setupUserAndOrgContext`, `scripts/pendo.ts`, the side navigation                | Written against irene, never run against a live subscription. See below                                                                                                                                                                                                                                                  |
| StoreKnox's product-guide container is unverified                    | `storeknox-layout`, `scripts/pendo.ts`                                           | The release row carries `sk-pendo-version-container` as irene does, but the guides are only drawn where Pendo is enabled, which no test can turn on                                                                                                                                                                      |
| No realtime server row                                               | `/dashboard/status`                                                              | irene shows a fourth row for the WebSocket while signed in; the socket is unbuilt                                                                                                                                                                                                                                        |
| Support address gated two ways                                       | `register-invitation-invalid`, the locked-account message, the page-failure card | irene uses two different rules and the port keeps each one where irene has it. See below                                                                                                                                                                                                                                 |
| The notification list loads as a skeleton, not a spinner             | `notifications/components/loading-skeleton.tsx`                                  | irene centres an `AkLoader` in a 12.5em band. Ours stands in four rows shaped as the real ones, so the panel does not resize when they arrive                                                                                                                                                                            |
| The support widget renews its token for as long as the session lasts | `scripts/freshdesk.ts`                                                           | irene answers the widget's expiry callback with a token and no callback of its own, so the next expiry is never answered and support loses the account after four hours. Ours passes the callback each time                                                                                                              |
| Eight route shells exist only for notification links                 | `/dashboard/file/$fileId` and seven others                                       | irene's notification messages link into the file, analysis, dynamic-scan, SBOM, store-monitoring, StoreKnox inventory and project-settings pages. Each is a `RouteShell` so the links resolve and navigate; each is replaced as its page is migrated                                                                     |
| The notifications page is a route shell                              | `/dashboard/notifications`                                                       | The dropdown's "View All Notifications" link needs a destination. The full page, its read/unread filter and its pagination are unbuilt                                                                                                                                                                                   |
| Each notification checks its context before rendering                | `notifications/components/messages/*/context.ts`, `notification-map.tsx`         | irene reads the context straight off the model. Ours declares a zod schema per message, which the map parses before handing it over, so a payload that has drifted renders as its code rather than as a message with holes. See below                                                                                    |
| Notification message layout is unverified against production         | `features/notifications/components/messages/`                                    | All 44 are ported from irene's templates and SCSS. Every one renders from a real payload, but only two have been compared against production for layout. See below                                                                                                                                                       |
| Six notification codes render as their code                          | `notifications/components/notification-map.tsx`                                  | mycroft sends `NF_AUTOPILOT_DAST_ERRORED` and five StoreKnox app-request codes that irene has no template for either. They fall through to the error message, which names the code. Resolved when the product decides whether they should appear                                                                         |
| StoreKnox and offensive security render in the dashboard layout      | `/dashboard/storeknox/…`, `/dashboard/offensive-security`                        | irene gives each product its own wrapper, navigation and title. Ours are route shells nested under the dashboard layout, so they carry its navigation and read as `… \| VAPT \| Appknox`. Resolved when each gets a layout, as reporting now has                                                                         |
| Reports cannot be emailed on a schedule or added to a dashboard      | The chat at `/dashboard/reports/generate`                                        | Made in the chat, opened at `/dashboard/reports/preview/$reportId`, saved there where the mode allows (Advanced, not Basic), and renamed, pinned, downloaded or deleted at `/dashboard/reports/saved`. Asked to schedule a report or add it to a dashboard, the chat says it's coming soon. Both wait on product answers |

### The two support-address rules

irene decides whether to link `support@appknox.com` in two different ways, and
the port follows irene screen by screen:

- The invalid-invitation screen reads `whitelabel.isEnabled()`, the
  `WHITELABEL_ENABLED` build flag (`register-oidc-error/index.ts:20`).
- The locked-account message and the page-failure card read
  `whitelabel.is_appknox_url`, the host
  (`user-login/via-username-password/index.ts:29`, `perform-mfa/index.ts:40`).

Both rules give the right answer in production: an Appknox deployment links the
address, a whitelabel one does not. They only disagree on localhost and staging,
where the build flag is unset but the host is not `secure.appknox.com` — so the
invitation screen links the address and the other two print it as plain text.

### Notification message templates need a second pass

The 44 message components, the dropdown and the message row are ported from
irene's `notifications-page` and `notifications-dropdown` templates and their
SCSS, value by value: the stack spacings, the type scale, the weights and the
colours all resolve to the same pixels and hex codes irene renders.

Every one of the 44 has been rendered from a real payload: each event was fired
on a local mycroft, read back through `GET /api/v2/nf_in_app_notifications` and
run through its own schema. What that does not cover is layout — only the
dropdown list and the SBOM message have been compared against production for
spacing, weight and colour, so the port is still only as good as the reading of
each template. Four things are worth looking at first when someone does compare
them:

- **The risk-status card.** irene lays the six severities out with
  `grid-template-rows: 1fr 1fr 1fr` and `grid-auto-flow: column`, so they fill
  down the left column before the right: Critical, High, Medium, then Low,
  Passed, Untested. A row-first grid reads plausibly and is wrong, which is how
  it was built the first time.
- **The namespace approval block.** The request and the approve and reject
  buttons share one bordered box; the links sit outside it. The standing comes
  from the namespace itself rather than the notification, and a namespace that
  404s counts as rejected, because rejecting removes it.
- **The per-message spacing.** irene's spacing utilities and `AkStack @spacing`
  both count in `0.5em` steps, so `pt-1` is 7px and `@spacing='2'` is 14px — not
  14px and 28px. Every gap in this module was wrong by a factor of two until
  that was traced.
- **Values the spacing scale cannot express.** The SBOM summary separates its
  counts by `1.25em`, which is 17.5px at a 14px root and needs a multiplier of
  4.375. Tailwind takes at most two decimal places, so the class generated no
  CSS and the counts ran together. It is rounded to the nearest step the scale
  has. A gap, padding or margin needing three decimals has to be rounded the
  same way — the class will not fail, it will silently do nothing.

What is deliberately not ported: the messages' deep links point at route shells
rather than real pages, and the notifications page itself is a shell, both
listed above.

### Pendo is written but has never run

The agent, the account it identifies and the badge the navigation carries are
all ported from irene: `installProductGuides` loads the agent behind a queueing
stub, `identifyForProductGuides` names the visitor by user id and the account by
email domain, and the release row in the navigation carries
`ak-pendo-version-container` and opens the guide the badge stands for. All of it
is off unless `IRENE_ENABLE_PENDO` is set, which is how irene gates it too.

None of it has been seen working. Switching it on locally never reached a guide
or the Visual Design Studio, and the attempt turned up two things to settle
before anyone calls this done:

- **Local configuration does not reach the app in dev.** `IRENE_*` keys are
  frozen into the bundle by Vite's `define`, and the dev server does not
  substitute `__BUILD_CONFIG__` in `@irene/config` — so every key falls back to
  its default however the environment is set, and no plugin can be switched on
  from a developer's machine. A deployment is unaffected: it injects
  `runtimeconfig.js`, which wins over the build tier.
- **Nothing is known about the subscription.** The agent key is irene's
  production one, hardcoded as irene hardcodes it. Pendo recommends a separate
  key and prefixed visitor ids for non-production, and the designer only opens
  on a host the subscription allows.

Revisit when the app is served somewhere Pendo accepts: confirm the agent
loads, that `pendo.validateInstall()` answers, that the release row opens a
badge guide, and decide whether a non-production key belongs in
`integrations.pendo_key` — the installer already prefers it over the built-in
one.

### AI report charts take their colours from tones and a dedicated palette

Luna sends `tones` with a chart: the meaning of the values in its x or series
column (`critical`, `android`, `success`, and so on). Each tone maps to one
token in `chart-dataset.ts` (`TONE_COLORS`), so a "findings by severity" donut
draws Critical in the severity red whatever its position, and a single-series
bar chart over severity or platform colours each bar by its category. Series
whose values all have severity tones stay locked and in severity order; reports
saved before tones existed fall back to matching the names Critical, High,
Medium, Low, Passed, Untested, Android and iOS. A colour the reader picks for a
series still wins over its categories' tones.

What carries no meaning takes `--color-chart-1..5` in turn: blue, magenta,
violet, amber, teal. It uses no red, because red reads as Critical, and none of the
severity hues. The order was checked with a colour-blind palette validator:
every neighbouring pair stays apart (worst colour-blind dE 10, normal vision at
least 15). Past five series, the rest fold into Other. It replaces the unused shadcn
`--color-chart-1..5`, which pointed at the brand and status colours.
`--color-android` and `--color-ios` are the Ember app's values.

The chart's SVG draws its text, grid and strokes with tokens. The downloaded
SVG and PNG are built from computed styles, which the browser resolves to real
colours, so they carry no `var()`.

### AI report charts follow the redesigned boards, with a few deliberate differences

Marks are capped at 28px with a 4px rounded data end and a square baseline,
stacked segments are 2px apart instead of stroked, and only a stack's far end is
rounded. Lines are 2px with a ringed end dot and the latest value and name at
their end (left to the legend when the ends are under 16px apart); values above
every point show only when Values is All. A horizontal bar of one measure is a
ranking: rank, platform dot, a track, the value at the tip, no value axis. A
donut or pie has at most six parts, five and Other, and a side list instead of
labels on the ring. A heatmap is one blue ramp (`--color-seq-1..8`), zero cells
blank with an en dash. Bars with a line are two panels sharing the x axis, never
two value axes.

Differences from the boards: gridlines are `neutral-100` and axis lines
`neutral-200` (the board's baseline is `neutral-300`); the ranking track is
`neutral-100` so it reads on white; a stacked area's bands are 20% rather than
10%, or they vanish. The legend shows for two series or more unless Customize
turns it off, and for one only when it turns it on.

Number tiles take Luna's `previous` and `compare` (which direction is good per
total). A change in the good direction is green, against it red, and grey when
Luna names no good direction or nothing changed. Without `compare`, a rise is
good unless the measure's name says findings, critical or high. With no
`previous`, a report whose chart names an x column and has several rows is read
as periods: the latest value, the change from the one before, and a sparkline.

### AI reporting behaviour settled in review

These are deliberate, so QA should not raise them:

- **No development mock in the chat.** The chat always talks to Luna; the
  sample conversation it could show in development, and its "nothing is sent"
  notice, are gone. Tests drive the chat through MSW handlers that act as Luna
  (`apps/dashboard/tests/luna`).
- **A missing stream goes straight to polling.** When Luna answers the event
  stream with 404, or 410 for a stream switched off, the page polls the events
  every second at once. No retry changes that answer, so none is made.
- **Only what the server sends counts as hearing from it.** A stream that
  fails or closes early is opened again after 0.5 s, 1 s and 2 s, then the page
  polls. Before, opening the stream counted as hearing from it, so a stream
  refused with a 5xx reset the count every time and was retried for ever. Now
  only a piece of the body (an event or a keep-alive) resets it.
- **Save changes shows its radios.** On a saved report with changes, the two
  choices in Save changes (Update this report, Save as new report) each show a
  visible radio, not only a highlighted card, so the choice reads without
  colour.
- **An emptied title asks for a name.** Clearing a generated report's title
  keeps the field open with "Give the report a name." rather than putting the
  old title back without a word.
- **Only leaving the page asks about unsaved changes.** The guard on a saved
  report with unsaved changes blocks a change of pathname. A change to the
  search params alone, such as the table's page or page size, stays on the
  report and asks nothing.
- **Filter value options pick on press, and +N is a button.** In a filter's
  value field, an option is chosen on mouse down, so the field keeps focus and
  the list stays open. The +N chip for values folded away is a button, so the
  keyboard can reach the tooltip that lists them.
- **Three raw elements stay.** The chat's markdown renderer
  (`ak-message-response`) draws a markdown table as a plain `<table>`, because
  `AkTable` takes column definitions and cell renderers and cannot render
  markdown children. The colour picker's hue slider stays an
  `<input type="range">` and the filter value field's combobox stays an
  `<input>`: no Ak component covers either.
