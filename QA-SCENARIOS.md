# QA scenarios

Everything built and verified since the React migration started, by screen.
Updated at the end of each milestone.

Some states are hard to produce against a real backend (a held request, a 429, a
spent invitation). Those are exercised with MSW scenarios named in the URL —
`?mock=oidc:consent`. They run in development only, answer nothing but the
endpoints the scenario names, and leave everything else to the real API. They
are added while a milestone is tested and removed once it is signed off, so ask
for the ones a table names to be restored when you need them.

## Login

| Scenario                      | How to get there                                                  | Expected                                                           |
| ----------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------ |
| Sign in with a password       | `/login`, valid credentials                                       | Lands on the dashboard at `/`                                      |
| Wrong password                | `/login`, wrong password                                          | Message under the password field                                   |
| Locked account                | `/login`, wrong password until the account locks                  | Message under the field, with a password reset link                |
| Rate limited                  | `/login`, repeated attempts                                       | Countdown notice, form disabled until it ends                      |
| Request never reaches the API | `/login` with the network off                                     | "Network error" notification                                       |
| Session expired               | `/login?sessionExpired=true`                                      | Alert above the form                                               |
| Deactivated account           | `/login?userInactive=true`                                        | Alert takes priority over the expiry one                           |
| Signed out from another tab   | `/login?unauthenticated=true`                                     | Alert above the form                                               |
| SSO only                      | `/login`, address on an organisation that allows nothing but SSO  | Password field hidden, SSO button submits                          |
| SAML sign-in                  | `/login`, SAML account, press the SSO button                      | Leaves for the provider, returns to `/saml2/redirect` and signs in |
| SAML refused                  | `/saml2/redirect?err=any`                                         | Back to `/login` with the provider's error                         |
| OIDC sign-in                  | `/login`, OIDC account, press the SSO button                      | Same, returning to `/sso/oidc/redirect?code=…&state=…`             |
| OIDC refused                  | `/sso/oidc/redirect?error=access_denied`                          | Back to `/login` with the provider's error                         |
| Registration link             | `/login` on a deployment whose configuration enables registration | Footer offers "Register today"                                     |
| Deep link while signed out    | Open any `/dashboard/…` URL signed out                            | `/login?unauthenticated=true&redirectTo=…`, returns there after    |

## Two-factor

Reached from `/login` once the password step passes; there is no URL of its own.

| Scenario           | How to get there                                 | Expected                                    |
| ------------------ | ------------------------------------------------ | ------------------------------------------- |
| Authenticator code | `/login` with an account holding an app factor   | Code step replaces the password step        |
| Emailed code       | `/login` with an account holding an email factor | Same, worded for email                      |
| Mandatory 2FA      | `/login` on an organisation that mandates it     | Notice says so rather than looking optional |
| Optional 2FA       | `/login` with a user who chose it themselves     | No mandate notice                           |
| Wrong code         | Submit a bad code                                | Message on the code field                   |
| Too many codes     | Submit bad codes until it locks                  | Password reset offered                      |

## Session

| Scenario                  | How to get there                          | Expected                                              |
| ------------------------- | ----------------------------------------- | ----------------------------------------------------- |
| Restore a session         | Reload `/` while signed in                | Stays signed in, one check per load                   |
| Credential refused        | Clear the token in DevTools, reload `/`   | Stored session cleared, back to `/login`              |
| Sign out                  | `/`, press Logout                         | Session cleared, lands on `/login`                    |
| Sign out in another tab   | Open `/` twice, log out in one            | The other tab follows to `/login`                     |
| Sign in in another tab    | Open `/login` twice, sign in in one       | The other tab follows into the dashboard              |
| Second sign-in in one tab | `/login`, sign in, log out, sign in again | Loading screen appears again, not just the first time |

## Forgotten password

| Scenario                | How to get there                                    | Expected                                            |
| ----------------------- | --------------------------------------------------- | --------------------------------------------------- |
| Request a link          | `/recover`                                          | Same confirmation whether or not the account exists |
| Rate limited            | `/recover`, repeated requests                       | Countdown notice                                    |
| Open a valid link       | `/reset/<token>` from the email                     | Password form                                       |
| Spent or unknown link   | `/reset/not-a-real-token`                           | "Invalid link" message, no form                     |
| Link check fails        | `/reset/<token>` while the check answers 500 or 429 | Message with a retry button                         |
| Mismatched confirmation | `/reset/<token>`, two different passwords           | Message under the confirmation, no API call         |
| Password rejected       | `/reset/<token>`, a password the API refuses        | Message under the password field                    |
| Reset succeeds          | `/reset/<token>`, a valid password                  | Back to `/login` with a confirmation                |

## Registration

| Scenario                      | How to get there                                                 | Expected                                                   |
| ----------------------------- | ---------------------------------------------------------------- | ---------------------------------------------------------- |
| Register                      | `/register`                                                      | "Registration has been initiated." and check-your-email    |
| Address already registered    | `/register` with an address that already has an account          | Identical screen — never reveals who has an account        |
| Invalid address or company    | `/register` with values the API refuses                          | Message under the field named by the API                   |
| reCAPTCHA refused             | `/register` from an IP scoring low                               | Notification with the API's message, form keeps its values |
| Registration switched off     | `/register` on a deployment that disables it                     | Generic "Something went wrong" notification                |
| Server error                  | `/register` while the API answers 500                            | Same notification                                          |
| Rate limited                  | `/register`, repeated attempts                                   | Countdown notice                                           |
| Slow response                 | `/register` with the request held                                | Submit button holds its loading state                      |
| Registration hosted elsewhere | `/register` on a deployment with an external `registration_link` | Leaves for that URL                                        |
| Registration disabled         | `/login` on a deployment with no link and registration off       | Login card shows no footer                                 |

reCAPTCHA is never mocked: the widget loads from recaptcha.net and issues a real
token; only the request carrying it is answered by a scenario.

## Invite registration

| Scenario                        | How to get there                                                      | Expected                                                               |
| ------------------------------- | --------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Redeem an invitation            | `/register-via-invite/<token>` from the email                         | Email and company prefilled and read-only, submit signs the account in |
| Invitation loading              | `/register-via-invite/<token>` with the read held                     | Skeleton in the form's shape                                           |
| Link no longer valid            | `/register-via-invite/not-a-real-token`                               | Illustration, "Something went wrong", support link, no form            |
| Support link on an Appknox host | The invalid link above on an Appknox-hosted deployment                | Support word links to support@appknox.com                              |
| Support link, whitelabelled     | The invalid link above on a whitelabelled deployment                  | Support word is plain text                                             |
| Username taken                  | `/register-via-invite/<token>` with an existing username              | Message under the username field                                       |
| Password rejected               | `/register-via-invite/<token>` with a short or common password        | Message under the password field                                       |
| Confirmation mismatch           | `/register-via-invite/<token>`, two different passwords               | Message under the confirmation                                         |
| Terms not accepted              | `/register-via-invite/<token>`, box left unticked                     | Message under the checkbox                                             |
| Link spent while filling in     | Redeem the token elsewhere, then submit the open form                 | Generic notification                                                   |
| Client-side rules               | `/register-via-invite/<token>`, username under 3 or password under 10 | Message appears on submit, clears as the field is corrected            |

## OIDC authorization

Appknox acting as the identity provider. Every row below is a URL to paste into
the address bar while signed in — no token to mint, any `oidc_token` value works
under a mock. The client's callback is `https://example.com/callback`, which is
a placeholder page: read its query string, not its contents.

The one row without a mock is the live flow against the local backend, which
needs a real token.

| Scenario                  | How to get there                                                                         | Expected                                                                        |
| ------------------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| Token being checked       | `/dashboard/oidc/redirect?oidc_token=mock&mock=oidc:validating`                          | Spinner on the redirect page, nothing else                                      |
| Spent or unknown token    | `/dashboard/oidc/redirect?oidc_token=mock&mock=oidc:invalid-token`                       | Error state: illustration, "Invalid OIDC Token", Dashboard Home and Login again |
| Refusal with no wording   | `/dashboard/oidc/redirect?oidc_token=mock&mock=oidc:refused-without-reason`              | Same, headed "Something went wrong"                                             |
| Refusal owned by a client | `/dashboard/oidc/redirect?oidc_token=mock&mock=oidc:refused-to-client`                   | Leaves for the callback with `error=invalid_scope`, error state never shown     |
| Consent screen            | `/dashboard/oidc/redirect?oidc_token=mock&mock=oidc:consent`                             | Three scopes, Cancel and Authorize side by side under a divider                 |
| Authorize                 | Open `oidc:consent`, press Authorize                                                     | Leaves for the callback with `code` and `state=xyz`                             |
| Cancel                    | Open `oidc:consent`, press Cancel                                                        | Same callback with `error=access_denied` and `state=xyz`                        |
| One scope                 | `/dashboard/oidc/redirect?oidc_token=mock&mock=oidc:consent-single-scope`                | List holds one row                                                              |
| Long name, many scopes    | `/dashboard/oidc/redirect?oidc_token=mock&mock=oidc:consent-overflowing`                 | Card holds a six-row list and a wrapping heading without overflow               |
| Consent request in flight | `/dashboard/oidc/redirect?oidc_token=mock&mock=oidc:consent-loading`                     | Spinner, no consent card                                                        |
| Already granted           | `/dashboard/oidc/redirect?oidc_token=mock&mock=oidc:already-granted`                     | Nothing asked, leaves for the callback with a code straight away                |
| Consent request refused   | `/dashboard/oidc/redirect?oidc_token=mock&mock=oidc:consent-refused`                     | Error state                                                                     |
| Decision fails            | Open `oidc:decision-fails`, press Authorize                                              | Toast reads "The request could not be completed", card stays                    |
| Decision in flight        | Open `oidc:deciding`, press Authorize                                                    | Authorize spins, Cancel disabled, nothing navigates                             |
| Dashboard Home            | Open any error state, press Dashboard Home                                               | Lands on `/`; browser back does not return to the spent token                   |
| Login again               | Open any error state, press Login again                                                  | Signs out and lands on `/login`                                                 |
| Signed out on arrival     | Log out, then open any row above                                                         | Login page, then back to the same URL with its token intact after signing in    |
| Live flow, no mock        | `GET api/v2/oidc/authorize/` with a registered `client_id`, follow the redirect it gives | Full flow against the local backend; the token is single use and lasts 300s     |

The error state's signed-out wording is not reachable through the routes: the
`_authenticated` guard catches a missing session first. It covers a session that
dies between the guard and the token check.

## App boot and route failures

| Scenario                  | How to get there                                             | Expected                                                     |
| ------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------ |
| Cold boot with a session  | Reload `/` while signed in                                   | Loading screen covers the app, its bar advances to the end   |
| Configuration in flight   | Reload `/login` with `api/v2/frontend_configuration` held    | Logo and footer hold their space for 15 seconds, then render |
| Signed-in setup in flight | Reload `/` with `api/organizations` held                     | Loading screen stays up                                      |
| Setup fails               | Reload `/` while `api/organizations` answers 500             | Failure card: retry, email support, log out                  |
| Retry succeeds            | From that card, restore the API and press Retry              | Page renders                                                 |
| Retry fails again         | From that card, press Retry while it still fails             | Failure card stays, no duplicate messages                    |
| Unknown URL               | `/not-a-real-page`                                           | "Page not found", with the line on why it may be missing     |
| Page navigation           | Move between `/` and `/dashboard/oidc/redirect?oidc_token=x` | Thin progress bar at the top, no full-screen cover           |

## Home

Reached at `/dashboard/home`. Every scenario here signs itself in, so no login
step is needed — open the URL as it is written.

The product names follow the host: anything but an Appknox host is somebody
else's brand, so the first two cards are named after what they do. Open
`http://secure.appknox.com.localhost:4200/…` to see the Appknox names, and
`http://localhost:4200/…` to see the whitelabel ones.

| Scenario            | How to get there                                    | Expected                                                             |
| ------------------- | --------------------------------------------------- | -------------------------------------------------------------------- |
| Every product       | `/dashboard/home?mock=home:all`                     | Five cards: VAPT, StoreKnox, offensive security, reporting, security |
| Appknox names       | The same URL on `secure.appknox.com.localhost:4200` | First two cards read Appknox and StoreKnox                           |
| Nothing to choose   | `/dashboard/home?mock=home:appknox-only`            | Redirected straight to `/dashboard/projects`, no card shown          |
| StoreKnox entitled  | `/dashboard/home?mock=home:storeknox`               | Two cards                                                            |
| Security permission | `/dashboard/home?mock=home:security`                | Two cards; the security one opens `/security/projects` in a new tab  |
| Self-hosted install | `/dashboard/home?mock=home:enterprise`              | Reporting is entitled but withheld — two cards                       |
| Whitelabel branding | `/dashboard/home?mock=home:whitelabel`              | The Sentinel logo above the heading                                  |
| Sign out            | Any of the above, press Logout                      | Session cleared, lands on `/login`                                   |
| Narrow window       | Any of the above, resize below the card row's width | Cards wrap, none stretches to fill the row                           |

## System status

Reached at `/dashboard/status`, outside both guards, so no session is needed.

| Scenario          | How to get there                                   | Expected                                                                |
| ----------------- | -------------------------------------------------- | ----------------------------------------------------------------------- |
| Everything up     | `/dashboard/status?mock=status:all-up`             | Three rows, all Operational                                             |
| Everything down   | `/dashboard/status?mock=status:all-down`           | All three Unavailable; storage carries the proxy hint                   |
| Object store down | `?mock=status:storage-down`                        | Storage Unavailable, the other two Operational                          |
| Device farm down  | `?mock=status:devicefarm-down`                     | Device farm Unavailable                                                 |
| API down          | `?mock=status:api-down`                            | API server Unavailable                                                  |
| Checks in flight  | `?mock=status:checking`                            | All three rows stay on Checking, then turn Operational after 15 seconds |
| Refocus           | `?mock=status:all-up`, leave the tab and come back | Every check runs again                                                  |
| Old address       | `/status`                                          | Replaced by `/dashboard/status`, no entry in the back stack             |
| Language          | Any of the above, switch below the card            | Systems, statuses and the heading follow                                |

## Store Release Readiness

Reached at `/dashboard/store-release-readiness`, from the side navigation's release readiness item. Three
screens: the list of scans, a scan's results at `/dashboard/store-release-readiness/scan-results/:scanId`, and a
finding at `/dashboard/store-release-readiness/scan-results/:scanId/findings/:findingId`.

All three addresses are irene's own routes: irene draws its chrome and mounts one React screen,
`StoreReleaseReadiness`, which draws whichever page the address names and moves between them itself. Run
`pnpm start` and open the addresses on port 4200; after a change to the React side, hard-reload so irene
picks up the rebuilt embed stylesheet. The same pages also run in the standalone React app.

This app has no development MSW worker yet, so no `?mock=` scenario can be served
for this screen. Every row needs a real account with data in the state it names.
The states only a scenario can reliably produce are listed here under the names
they take once a worker exists, `?mock=store-release-readiness:<name>`:

| Scenario name           | State                                                        |
| ----------------------- | ------------------------------------------------------------ |
| `scan-in-progress`      | A scan still running, then completing over the socket        |
| `scan-partial`          | A scan that finished partially                               |
| `scan-failed`           | A failed scan, with its failure panel                        |
| `scan-not-started`      | A scan that has not started                                  |
| `empty-list`            | An account with no scans                                     |
| `report-generating`     | A report whose PDF is still being built                      |
| `report-refresh`        | A completed report with a refresh available                  |
| `finding-missing`       | A finding that answers 404, which returns to its scan        |
| `finding-error`         | A finding that answers 500, which shows the route error card |
| `override-rate-limited` | An override that answers 429                                 |

| Scenario                       | How to get there                                                                                                                                                                         | Expected                                                                                                                                                                                                                                                               |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Placeholder, list              | Reload `/dashboard/store-release-readiness` with the network throttled                                                                                                                   | irene's placeholder of the heading card and six cards, then the React list in the same places; one wait, no second loader in between                                                                                                                                   |
| Placeholder, scan              | Reload a scan's address with the network throttled                                                                                                                                       | The trail line and irene's scan skeleton, then the scan page                                                                                                                                                                                                           |
| Placeholder, finding           | Reload a finding's address with the network throttled                                                                                                                                    | A full-width header placeholder and three sections, then the finding                                                                                                                                                                                                   |
| Placeholder, upsell            | Reload `/dashboard/store-release-readiness` throttled, as an organization without the module                                                                                             | The banner, three feature lines and a button placeholder, then the upsell                                                                                                                                                                                              |
| Moving between pages           | List → a card → a row → the "Scan results" crumb → the first crumb                                                                                                                       | Each page draws in place: no irene placeholder, no flash of an empty main area, no full page load; the address changes each time                                                                                                                                       |
| Side navigation from a scan    | Open a card from the list, then press Store Release Readiness in irene's side navigation; do the same from a finding                                                                     | The list draws in place each time, the address is a new entry, and Back returns to the scan or finding                                                                                                                                                                 |
| Back and Forward               | After the moves above, press Back three times, then Forward                                                                                                                              | Each press opens the page its address names. A press onto a page of another irene route than the one irene last transitioned to (here, after the screen opened at the list, Forward onto the scan or finding) remounts the screen behind that page's irene placeholder |
| Scroll between pages           | Scroll the list down, open a card; scroll the scan down, open a row; press the trail back to the scan                                                                                    | Each page opens at the top                                                                                                                                                                                                                                             |
| Scroll on a filter             | Scroll a scan page to its table and pick a status                                                                                                                                        | The table narrows and the page stays where it was                                                                                                                                                                                                                      |
| Not entitled                   | `/dashboard/store-release-readiness` as an organization without the module                                                                                                               | Upsell: "Introducing Store Release Readiness", an image, three features and an "I'm interested" button                                                                                                                                                                 |
| Not entitled, upsell hidden    | The same, on an organization that hides upsells                                                                                                                                          | Redirected to `/dashboard/projects`                                                                                                                                                                                                                                    |
| Ask to be contacted            | Upsell, press "I'm interested"                                                                                                                                                           | Thank-you with the support address replaces the button; the button does not come back after a reload                                                                                                                                                                   |
| Contact refused                | Upsell, press the button while the API answers 400 or 500                                                                                                                                | Notification with the server's message, or "Please try again"; the button stays                                                                                                                                                                                        |
| Asked from irene               | Upsell on a browser that asked in irene                                                                                                                                                  | The button shows once more, as irene's remembered answer is not read                                                                                                                                                                                                   |
| List of scans                  | `/dashboard/store-release-readiness` with scans                                                                                                                                          | A summary bar and counts, then a card per scan: icon, name, package, platform, verdict chip, status; the pagination reads "… of N Scans"                                                                                                                               |
| Verdict note                   | Hover a high, medium or low verdict chip on a card, or Tab to it; the same on the risk label of a scan's page                                                                            | Tooltip: "We check what's detectable in the build…"; a pending verdict has no tooltip and takes no focus                                                                                                                                                               |
| First scan in progress         | An account whose latest scan is still running, open `/dashboard/store-release-readiness`                                                                                                 | Card with the spinner and a loading verdict chip, then the scan page shows "Assessment in progress"                                                                                                                                                                    |
| Partial scan                   | An account with a partially completed scan, open `/dashboard/store-release-readiness`                                                                                                    | Card with the partial status; its scan page lists the findings that ran                                                                                                                                                                                                |
| Failed scan                    | An account with a failed scan, open `/dashboard/store-release-readiness`                                                                                                                 | Card marked failed; its scan page says so                                                                                                                                                                                                                              |
| Scan not started               | An account with a scan not yet started, open `/dashboard/store-release-readiness`                                                                                                        | Card marked not started with the grey tower                                                                                                                                                                                                                            |
| No scans yet                   | An account with no scans, open `/dashboard/store-release-readiness`                                                                                                                      | Empty state asking for an upload, no cards                                                                                                                                                                                                                             |
| List loading                   | Reload `/dashboard/store-release-readiness`                                                                                                                                              | Six card-shaped skeletons in the grid, then the cards in the same places                                                                                                                                                                                               |
| List fails                     | `/dashboard/store-release-readiness` while the scan list answers 500                                                                                                                     | Retried twice, then a notification and "Something went wrong, please try again" with a Retry button; no upload prompt. Press Retry once the API answers and the cards appear                                                                                           |
| A later page fails             | Page forward while the next page answers 500                                                                                                                                             | Notification; the cards already shown stay                                                                                                                                                                                                                             |
| Search                         | Type in the search field                                                                                                                                                                 | The URL gains `?app_query=…` after a pause, results narrow, a clear button appears once the URL holds the query                                                                                                                                                        |
| Search from a number           | `/dashboard/store-release-readiness?app_query=123`                                                                                                                                       | The field shows 123 and the request carries it                                                                                                                                                                                                                         |
| Platform and risk filters      | Pick a platform, then a verdict                                                                                                                                                          | `?app_platform=…`, `?app_rejection_risk=…`; "Clear filter" resets them and drops them from the URL                                                                                                                                                                     |
| Unoffered filter value         | `/dashboard/store-release-readiness?app_platform=7`                                                                                                                                      | Shows "All", sends no platform                                                                                                                                                                                                                                         |
| Nothing matches                | Filter or search to nothing                                                                                                                                                              | No-results panel, distinct from the empty state                                                                                                                                                                                                                        |
| Paging                         | Move between pages and change the page size                                                                                                                                              | `?app_offset=…`, `?app_limit=…`; defaults leave the URL                                                                                                                                                                                                                |
| Open a scan                    | Press a card                                                                                                                                                                             | Scan page; crumbs "Store Release Readiness / Scan results"                                                                                                                                                                                                             |
| Scan page, completed           | A completed scan                                                                                                                                                                         | File summary (icon, name, version, version code, last scanned), the progress bar and counts, then the assessment table                                                                                                                                                 |
| Scan page, expand              | Press the toggle beside the summary                                                                                                                                                      | Details open and close; the toggle says "Show more" or "Show less"                                                                                                                                                                                                     |
| Scan page, in progress         | An in-progress scan                                                                                                                                                                      | "Assessment in progress" in place of the table; no View report button                                                                                                                                                                                                  |
| Scan page, failed              | A failed scan                                                                                                                                                                            | Failed status, no table of results                                                                                                                                                                                                                                     |
| Scan page, not started         | A not-started scan                                                                                                                                                                       | Not-started summary                                                                                                                                                                                                                                                    |
| Scan page, loading             | Reload the scan page                                                                                                                                                                     | Skeleton of three panels and five rows                                                                                                                                                                                                                                 |
| Scan page, unknown scan        | `/dashboard/store-release-readiness/scan-results/0`                                                                                                                                      | Notification and the list, replacing the entry in the history; Back from the list never returns to the dead scan                                                                                                                                                       |
| Overridden count               | A scan with overridden findings                                                                                                                                                          | Summary notes how many were manually overridden to Passed, with a tooltip on the passed count                                                                                                                                                                          |
| Status chips                   | A scan page with failed blockers, failed warnings, overridden, passed and untested findings                                                                                              | Outlined chips with a coloured dot; blockers carry the outlined block icon, warnings the warning triangle, both chips' icon and label in `#ff2151`; failed dots `#ff2151`, passed `#10b981`                                                                            |
| Status filter                  | Pick a status in the table                                                                                                                                                               | `?status=…`; a bad value shows everything                                                                                                                                                                                                                              |
| Category filter                | Open the category popover, search, tick two                                                                                                                                              | Trigger reads "Category - first + 1"; the URL holds `?categories=[…]`; search clears on close                                                                                                                                                                          |
| Stale category in a link       | `/dashboard/store-release-readiness/scan-results/:scanId?categories=["nope"]`                                                                                                            | Every row shows; the trigger says only "Category"                                                                                                                                                                                                                      |
| Filtered to nothing            | Combine filters that match no row                                                                                                                                                        | "No assessments match your current filters", with "Try Adjusting Filters"                                                                                                                                                                                              |
| Reload keeps filters           | Reload the scan page with filters set                                                                                                                                                    | The same filters and rows                                                                                                                                                                                                                                              |
| Row by keyboard                | Tab into a row, press Enter                                                                                                                                                              | Opens the finding; the policy link inside it also follows with Enter                                                                                                                                                                                                   |
| Row with a modifier            | Ctrl or Cmd click a row; middle-click the policy link                                                                                                                                    | Opens in a new tab                                                                                                                                                                                                                                                     |
| View report                    | A completed or partial scan, press "View report"                                                                                                                                         | Report drawer                                                                                                                                                                                                                                                          |
| Report, not generated          | Open the drawer for a scan with no report                                                                                                                                                | Offer to generate; nothing is requested until the drawer opens                                                                                                                                                                                                         |
| Report generating              | A completed scan whose report is still generating, press "View report"                                                                                                                   | "Generating..." with the generate button disabled; no polling, a reload shows the new state                                                                                                                                                                            |
| Report generate pressed        | Press Generate                                                                                                                                                                           | Button disabled while the request runs, then the generating state                                                                                                                                                                                                      |
| Report ready                   | A drawer with a finished report                                                                                                                                                          | Download and copy-password buttons; the password is shown                                                                                                                                                                                                              |
| Download                       | Press download                                                                                                                                                                           | Report opens in a new tab with no opener                                                                                                                                                                                                                               |
| Copy password                  | Press copy                                                                                                                                                                               | Success notification "Password copied"                                                                                                                                                                                                                                 |
| Report regenerate              | A finished report with a refresh available                                                                                                                                               | Offer to generate again                                                                                                                                                                                                                                                |
| Report fails                   | Open the drawer while the report list answers 500, or generate while it answers 500                                                                                                      | Notification; the drawer stays                                                                                                                                                                                                                                         |
| Report reopened                | Close and reopen the drawer                                                                                                                                                              | The report is read again                                                                                                                                                                                                                                               |
| Finding page, failed           | Open a failed finding as an owner or admin                                                                                                                                               | Header with category, title and status; an outlined edit icon button with an "Edit" tooltip; sections for the violation, description and fix                                                                                                                           |
| Finding page, passed           | Open a passed finding                                                                                                                                                                    | No edit button                                                                                                                                                                                                                                                         |
| Finding page, member           | Open a failed finding as a member                                                                                                                                                        | No edit or description button                                                                                                                                                                                                                                          |
| Override a finding             | As an owner or admin press the edit icon button                                                                                                                                          | Drawer asking why; "Yes, Ignore" stays disabled until the reason holds a non-space character                                                                                                                                                                           |
| Override saved                 | Submit a reason                                                                                                                                                                          | Success notification, the drawer closes, the finding shows overridden                                                                                                                                                                                                  |
| Override saved after closing   | Submit, then press Escape before it answers                                                                                                                                              | The notification still appears                                                                                                                                                                                                                                         |
| Override refused               | Submit while the API answers 400                                                                                                                                                         | The server's message; the drawer stays open                                                                                                                                                                                                                            |
| Cancel an override             | Press Cancel, open again                                                                                                                                                                 | Closed, and the reason field is empty                                                                                                                                                                                                                                  |
| Overridden finding             | Open an overridden finding as an admin                                                                                                                                                   | Heading band turns white; the description icon button opens a read-only drawer with the comment                                                                                                                                                                        |
| Unknown finding                | `/dashboard/store-release-readiness/scan-results/:scanId/findings/0`                                                                                                                     | Back to its scan, replacing the entry; Back from the scan returns to the page before, never to the dead finding                                                                                                                                                        |
| Finding fails to load          | Inside irene, `/dashboard/store-release-readiness/scan-results/:scanId/findings/:findingId` while the finding answers 500                                                                | This app's route error card, translated, with retry and support but no sign-out (irene's bar has it); not the router's "Something went wrong!"                                                                                                                         |
| Breadcrumbs                    | From the finding, press "Scan results", then the first crumb                                                                                                                             | Stays in the app each time; no full page load                                                                                                                                                                                                                          |
| Breadcrumbs after going back   | List → a scan → one of its findings → the first crumb → another app's card                                                                                                               | The trail reads Store Release Readiness / Scan Results, nothing carried over                                                                                                                                                                                           |
| Breadcrumbs irene recorded     | Reload a scan's address, then open one of its findings                                                                                                                                   | "Scan results" in the trail is a link and opens that scan                                                                                                                                                                                                              |
| Page titles                    | Each of the three screens, opened directly and reached from the one before                                                                                                               | The tab names the open page ahead of irene's title ("Scan results", "Policy Details") and follows each move; the list's heading reads "Store Release Readiness"                                                                                                        |
| Refresh after upload           | `/dashboard/store-release-readiness`, inside irene or standalone, with the upload popover closed; upload an app from a file, a link and a store each, and wait for it to reach analysing | The list is read again and the new scan appears                                                                                                                                                                                                                        |
| Refresh skipped                | The same with a platform filter set, or on another page                                                                                                                                  | The list is not read again                                                                                                                                                                                                                                             |
| Cleared filter stays cleared   | Inside irene, open `/dashboard/store-release-readiness?app_platform=1`, clear the filter, go to Projects from the side navigation and come back the same way                             | The list opens unfiltered, with no `app_platform` in the address                                                                                                                                                                                                       |
| Filters not kept after leaving | Inside irene, set a platform filter on the list, go to Projects from the side navigation and come back the same way                                                                      | The list opens unfiltered: unlike irene, the last filters are not restored (see DESIGN-DECISIONS)                                                                                                                                                                      |
| Language                       | Any of the above, switch the language                                                                                                                                                    | Labels, statuses, the logo's alt text and the toasts follow                                                                                                                                                                                                            |
| Scan finishing while open      | Open a scan that is still running and wait for it to finish                                                                                                                              | The scan page updates to its results without a reload                                                                                                                                                                                                                  |
| Report finishing while open    | Generate a report and keep the drawer open                                                                                                                                               | The drawer moves from Generating to the download row without a reload                                                                                                                                                                                                  |
| Override reason rejected       | Override with a reason the server rejects for the field                                                                                                                                  | The server's message under the Reason field; the drawer stays open                                                                                                                                                                                                     |
| Rate-limited override          | Override repeatedly until the account is rate limited                                                                                                                                    | Countdown notice only; no error toast beside it, the drawer stays open                                                                                                                                                                                                 |

## Mock scenarios

Every scenario below runs from the dev server with no backend. Name one in the
URL and open the page beside it. A scenario marked signed in writes its own
session, so no login step is needed; the rest clear whatever session is stored.

A scenario that holds a request open answers it after 15 seconds, so the screen
after the wait is reachable without a reload. Nothing is aborted: the request
stays in flight and is answered late, the way a slow server behaves. Add `&hold=`
to change that — `&hold=10` waits ten seconds and `&hold=forever` never answers.
`forever` is not forever on the dashboard and account setup endpoints: those
requests are abandoned after 30 seconds and land on the failure card. Everywhere
else the page waits for as long as the tab is open.

Where the product names matter, open the same URL on
`http://secure.appknox.com.localhost:4200` for the Appknox names and on
`http://localhost:4200` for the whitelabel ones.

| Scenario                     | Open                                                            | Expected                                                                             |
| ---------------------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `home:all`                   | `/dashboard/home?mock=home:all`                                 | Five cards: VAPT, StoreKnox, offensive security, reporting, security                 |
| `home:appknox-only`          | `/dashboard/home?mock=home:appknox-only`                        | Redirected to `/dashboard/projects`, no card shown                                   |
| `home:storeknox`             | `/dashboard/home?mock=home:storeknox`                           | Two cards                                                                            |
| `home:security`              | `/dashboard/home?mock=home:security`                            | Two cards; the security one opens `/security/projects` in a new tab                  |
| `home:enterprise`            | `/dashboard/home?mock=home:enterprise`                          | Reporting is entitled but withheld — two cards                                       |
| `home:whitelabel`            | `/dashboard/home?mock=home:whitelabel`                          | The Sentinel logo above the heading                                                  |
| `status:all-up`              | `/dashboard/status?mock=status:all-up`                          | Three rows, all Operational                                                          |
| `status:all-down`            | `/dashboard/status?mock=status:all-down`                        | All three Unavailable; storage carries the proxy hint                                |
| `status:storage-down`        | `/dashboard/status?mock=status:storage-down`                    | Storage Unavailable, the other two Operational                                       |
| `status:devicefarm-down`     | `/dashboard/status?mock=status:devicefarm-down`                 | Device farm Unavailable                                                              |
| `status:api-down`            | `/dashboard/status?mock=status:api-down`                        | API server Unavailable                                                               |
| `status:checking`            | `/dashboard/status?mock=status:checking`                        | All three rows stay on Checking                                                      |
| `login:success`              | `/login?mock=login:success`                                     | Any password signs in and lands on the dashboard                                     |
| `login:wrong-password`       | `/login?mock=login:wrong-password`                              | Both fields marked, message under the password                                       |
| `login:locked`               | `/login?mock=login:locked`                                      | Locked message, password reset offered in place of the button                        |
| `login:server-error`         | `/login?mock=login:server-error`                                | Notification carrying the server's message                                           |
| `login:rate-limited`         | `/login?mock=login:rate-limited`                                | 30-second countdown, no password error beside it                                     |
| `login:sso-optional`         | `/login?mock=login:sso-optional`                                | Password field and SSO button together                                               |
| `login:sso-only`             | `/login?mock=login:sso-only`                                    | No password field; the SSO button submits                                            |
| `login:mfa-app`              | `/login?mock=login:mfa-app`                                     | Authenticator code step — `123456` passes, anything else is refused                  |
| `login:mfa-email`            | `/login?mock=login:mfa-email`                                   | Same, worded for email                                                               |
| `login:mfa-mandatory`        | `/login?mock=login:mfa-mandatory`                               | Same, with the notice that the organization mandates it                              |
| `login:mfa-mandatory-email`  | `/login?mock=login:mfa-mandatory-email`                         | Same, worded for email                                                               |
| `login:check-held`           | `/login?mock=login:check-held`                                  | The username step keeps its spinner for 15 seconds, then moves on                    |
| `recover:sent`               | `/recover?mock=recover:sent`                                    | Confirmation telling the user to read their email                                    |
| `recover:unknown-account`    | `/recover?mock=recover:unknown-account`                         | The same check-your-email confirmation, which never says who has an account          |
| `recover:server-error`       | `/recover?mock=recover:server-error`                            | Notification, and the form keeps what was typed                                      |
| `recover:rate-limited`       | `/recover?mock=recover:rate-limited`                            | 30-second countdown, nothing else                                                    |
| `reset:valid-link`           | `/reset/mock-reset-token?mock=reset:valid-link`                 | Password form; a valid password returns to `/login`                                  |
| `reset:spent-link`           | `/reset/anything?mock=reset:spent-link`                         | Invalid-link message, no form                                                        |
| `reset:check-fails`          | `/reset/anything?mock=reset:check-fails`                        | Server-error message with an enabled Retry                                           |
| `reset:check-held`           | `/reset/anything?mock=reset:check-held`                         | The form holds its shape for 15 seconds, then renders                                |
| `reset:password-refused`     | `/reset/mock-reset-token?mock=reset:password-refused`           | Message under the password field                                                     |
| `register:accepted`          | `/register?mock=register:accepted`                              | "Registration has been initiated." and check-your-email                              |
| `register:field-refused`     | `/register?mock=register:field-refused`                         | Message under the company field                                                      |
| `register:disabled`          | `/register?mock=register:disabled`                              | Generic notification                                                                 |
| `register:elsewhere`         | `/register?mock=register:elsewhere`                             | Leaves for the registration link the configuration names                             |
| `invite:open`                | `/register-via-invite/mock-token?mock=invite:open`              | Email and company read-only, name prefilled                                          |
| `invite:no-company`          | `/register-via-invite/mock-token?mock=invite:no-company`        | Company field editable                                                               |
| `invite:spent`               | `/register-via-invite/mock-token?mock=invite:spent`             | Invalid-invitation state                                                             |
| `orginvite:open`             | `/invite/mock-invitation-token?mock=orginvite:open`             | Read-only email and organization; accepting asks the user to sign in                 |
| `orginvite:sso`              | `/invite/mock-invitation-token?mock=orginvite:sso`              | No password fields                                                                   |
| `orginvite:username-taken`   | `/invite/mock-invitation-token?mock=orginvite:username-taken`   | Message under the username field                                                     |
| `orginvite:spent`            | `/invite/anything?mock=orginvite:spent`                         | Invalid-invitation state                                                             |
| `boot:setup-fails`           | `/?mock=boot:setup-fails`                                       | Failure screen naming Error 500, with a support mailto carrying it                   |
| `boot:setup-unreachable`     | `/?mock=boot:setup-unreachable`                                 | Failure screen with no status named                                                  |
| `boot:retry-succeeds`        | `/?mock=boot:retry-succeeds`                                    | Failure screen; Retry loads the page                                                 |
| `boot:setup-held`            | `/?mock=boot:setup-held`                                        | Loading overlay stays up for 15 seconds, its bar advancing, then the page renders    |
| `boot:setup-timeout`         | `/?mock=boot:setup-timeout`                                     | Overlay for 30 seconds, then the failure card with no status, and no second attempt  |
| `boot:wait-messages`         | `/?mock=boot:wait-messages`                                     | Overlay for 28 seconds: the waiting message at 10s, the next at 25s, then the page   |
| `boot:slow-page`             | `/dashboard/status?mock=boot:slow-page`                         | Progress bar at the top for three seconds                                            |
| `boot:session-expired`       | `/?mock=boot:session-expired`                                   | Session cleared, back to `/login` with the expiry alert                              |
| `boot:config-held`           | `/login?mock=boot:config-held`                                  | Logo and footer hold their space                                                     |
| `boot:whitelabel-failure`    | `/?mock=boot:whitelabel-failure`                                | Failure screen with no Appknox support address                                       |
| `layout:vapt`                | `/dashboard/projects?mock=layout:vapt`                          | The dashboard's own bar: the upload section with both controls, and the walkthroughs |
| `layout:vapt-no-link-upload` | `/dashboard/projects?mock=layout:vapt-no-link-upload`           | The same, with no link control: uploading from a store link is sold separately       |
| `layout:offensive-security`  | `/dashboard/offensive-security?mock=layout:offensive-security`  | Its own navigation of one item, the upload section, and no walkthroughs              |
| `layout:security`            | `/security/projects?mock=layout:security`                       | Its own three items, and no bell: the product keeps no notifications                 |
| `layout:reporting`           | `/dashboard/reports/generate?mock=layout:reporting`             | "Reporting Engine" and the AI chip in the bar, no bell; the chip opens the drawer    |
| `layout:storeknox`           | `/dashboard/storeknox/inventory/app-list?mock=layout:storeknox` | Its own four items, and its own walkthroughs                                         |
| `layout:partner`             | `/partner/clients?mock=layout:partner`                          | The partner band above the page, with the clients tab alone                          |
| `layout:partner-analytics`   | `/partner/clients?mock=layout:partner-analytics`                | The same band, with the analytics tab beside it                                      |
| `layout:enterprise`          | `/dashboard/projects?mock=layout:enterprise`                    | A self-hosted install, which is offered no walkthroughs                              |
| `layout:every-product`       | `/dashboard/projects?mock=layout:every-product`                 | Every product entitled, so the switcher leads to all of them from any layout         |

The not-found page needs no scenario: open `/not-a-real-page`. `/status` should
replace itself with `/dashboard/status`.

## Product layouts

Each product renders its own layout: the navigation beside the page, and what
the bar carries. The scenarios above under `layout:` put each one on screen
with the entitlements it needs.

| Scenario                               | How to get there                                            | Expected                                                                          |
| -------------------------------------- | ----------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Switch product, keep the width         | Collapse the navigation in one product, open another        | The other product opens collapsed too: one width is stored for all of them        |
| The product being shown is not offered | Open the switcher in any product                            | That product is missing from the list; there is nothing to switch to in it        |
| Partner screens keep the dashboard     | `/partner/clients`                                          | The dashboard's own navigation, with the partner band above the page              |
| Partner screens offer no upload        | `/partner/clients`                                          | No upload section and no walkthroughs: the screens are not a scannable product    |
| Reporting explains its AI              | `/dashboard/reports/generate`, press the Powered by AI chip | A drawer titled "AI Powered Features", three sections, the last a three-item list |

## Dashboard navigation

The side navigation every signed-in page sits beside: the logo, the product
switcher, the items, and the chat, release and width rows below them. Each scenario patches
the organization, the account's standing or the deployment's configuration and
leaves the rest of the API alone.

| Scenario                          | How to get there                                           | Expected                                                                         |
| --------------------------------- | ---------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `nav:every-product`               | `/dashboard/projects?mock=nav:every-product`               | Every product is entitled, so the switcher holds all of them                     |
| `nav:appknox-only`                | `/dashboard/projects?mock=nav:appknox-only`                | Nothing beyond Appknox, so the switcher holds nothing to switch to               |
| `nav:storeknox`                   | `/dashboard/projects?mock=nav:storeknox`                   | StoreKnox alone                                                                  |
| `nav:offensive-security`          | `/dashboard/projects?mock=nav:offensive-security`          | Offensive security is entitled, so it is offered                                 |
| `nav:offensive-security-withheld` | `/dashboard/projects?mock=nav:offensive-security-withheld` | Offensive security is not entitled and the upsell is hidden, so nothing is shown |
| `nav:reporting`                   | `/dashboard/projects?mock=nav:reporting`                   | AI reporting on a hosted install, where it is offered                            |
| `nav:reporting-on-enterprise`     | `/dashboard/projects?mock=nav:reporting-on-enterprise`     | AI reporting on a self-hosted install, which is never sold it                    |
| `nav:security-dashboard`          | `/dashboard/projects?mock=nav:security-dashboard`          | The account may reach the security dashboard, which opens in a tab of its own    |
| `nav:chat-support`                | `/dashboard/projects?mock=nav:chat-support`                | The deployment carries a Freshchat key, so the navigation offers chat support    |
| `nav:no-chat-support`             | `/dashboard/projects?mock=nav:no-chat-support`             | The deployment carries no Freshchat key, so no chat row is shown                 |
| `nav:member`                      | `/dashboard/projects?mock=nav:member`                      | A member: no analytics, no billing, no subscription                              |
| `nav:admin`                       | `/dashboard/projects?mock=nav:admin`                       | An admin: analytics, but billing belongs to the owner                            |
| `nav:owner`                       | `/dashboard/projects?mock=nav:owner`                       | An owner: analytics and billing                                                  |
| `nav:owner-with-subscription`     | `/dashboard/projects?mock=nav:owner-with-subscription`     | An owner whose billing is hidden, so the subscription stands in for it           |
| `nav:owner-without-billing`       | `/dashboard/projects?mock=nav:owner-without-billing`       | An owner whose billing is hidden with nothing to stand in, so neither is shown   |
| `nav:partner`                     | `/dashboard/projects?mock=nav:partner`                     | An account that may reach the partner clients, marked beta in the navigation     |
| `nav:every-module`                | `/dashboard/projects?mock=nav:every-module`                | Privacy, SCA and release readiness are all entitled                              |
| `nav:no-modules`                  | `/dashboard/projects?mock=nav:no-modules`                  | None are entitled, so each is offered as an upsell                               |
| `nav:upsell-hidden`               | `/dashboard/projects?mock=nav:upsell-hidden`               | Nothing is entitled and the upsell is hidden, so privacy, SCA and readiness go   |
| `nav:public-apis`                 | `/dashboard/projects?mock=nav:public-apis`                 | The public APIs are bought, so the API documentation is offered                  |
| `nav:enterprise`                  | `/dashboard/projects?mock=nav:enterprise`                  | A self-hosted install: privacy and SCA go, release readiness stays               |
| `nav:many-projects`               | `/dashboard/projects?mock=nav:many-projects`               | A large organization, so the count beside Projects is at its widest              |
| `nav:no-projects`                 | `/dashboard/projects?mock=nav:no-projects`                 | A new organization, which counts none                                            |
| `nav:everything`                  | `/dashboard/projects?mock=nav:everything`                  | The fullest account there is: every product, every module, every permission      |
| `nav:nothing`                     | `/dashboard/projects?mock=nav:nothing`                     | The emptiest account there is: a member of an organization entitled to nothing   |

Three states have no scenario, because no API answers them. Whether the
deployment is whitelabelled is read from the host, so open the app on an
appknox.com host for the Appknox and StoreKnox names and logos, and on plain
localhost for VAPT and App Monitoring. The marketplace item and the product
guides are build flags: set `IRENE_ENABLE_MARKETPLACE` or `IRENE_ENABLE_PENDO`
in `public/runtimeconfig.js`.

## Top bar and notifications

No mock scenarios exist for these: notifications come from the server, so they
need an account with real ones. The bell shows the seven most recent unread.

| What to check    | How to get there                                      | Expected                                                         |
| ---------------- | ----------------------------------------------------- | ---------------------------------------------------------------- |
| Unread dot       | Any signed-in page with something unread              | A dot on the bell; it goes once everything is read               |
| Count            | Open the bell                                         | The pill beside "Notifications" matches what the server holds    |
| Mark all as read | Open the bell, use the control                        | The list empties and the count falls to zero                     |
| One at a time    | Click a row's dot                                     | The dot hollows and the count falls by one                       |
| Empty            | An account with nothing unread                        | The illustration and "No unread notifications"                   |
| Scrolling        | An account with seven unread                          | The list scrolls inside the panel rather than growing it         |
| Knowledge base   | A deployment with `freshdesk_configuration.widget_id` | The control opens the widget as a full-height panel on the right |

Compare each message against irene rather than reading it for plausibility —
all 44 are ported from its templates, and each renders from a real payload, but
only two have been checked against production for layout. They fall into six
shapes:

| Shape             | Message codes                                                                                                                                                                          | What is easy to get wrong                                                                          |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Scan completed    | `NF_SASTCMPLTD1`, `NF_DASTCMPLTD1`, `NF_APISTCMPLTD1`                                                                                                                                  | The risk card fills down the left column first: Critical, High, Medium, then Low, Passed, Untested |
| Namespace request | `NF_NSREQSTD1`, `NF_NSREQSTD2`, `NF_STR_URL_NSREQSTD1`, `NF_STR_URL_NSREQSTD2`                                                                                                         | The request and its buttons share one bordered box; the links sit outside it                       |
| Namespace settled | `NF_NSAPPRVD1/2`, `NF_NSAUTOAPPRVD1/2`, `NF_NSREJCTD1/2`                                                                                                                               | Only the `2` variants carry a link to the namespaces page                                          |
| Upload failed     | the eight `NF_UPLDFAIL*` and `NF_STR_URL_UPLDFAIL*` codes                                                                                                                              | The store variants carry a store link; `NPRJDENY2` adds a second line in a lighter grey            |
| Automated DAST    | the four `NF_AUTOMATED_DAST_*` codes                                                                                                                                                   | The file link sits inline between the two halves of one sentence                                   |
| Everything else   | `NF_SBOMCMPLTD`, `NF_AM_NEWVERSN`, `NF_SK_NEWVERSN`, `NF_SK_SUBEXP`, `NF_JIRA_PUSH_ERR`, `NF_OVRREQ_*`, `NF_PUBLIC_API_USER_UPDATED`, `NF_STR_URL_VLDTN_ERR`, the two upload successes | The SBOM summary separates its three counts; the error boxes are bordered, not filled              |

A code this build does not know states the code itself rather than rendering
nothing, so an unported message is visible rather than silent.

## Language and branding

| Scenario               | How to get there                                    | Expected                                      |
| ---------------------- | --------------------------------------------------- | --------------------------------------------- |
| Switch language        | `/login`, selector below the card                   | Page, labels and tab title follow immediately |
| Language persists      | Switch on `/login`, then reload                     | Same language after the reload                |
| Account language       | `/login`, sign in with a Japanese account           | Dashboard opens in Japanese                   |
| Whitelabel branding    | `/login` on a deployment with its own configuration | Its name, logo, favicon and colours           |
| No branding configured | `/login` on a plain deployment                      | Appknox name and logo                         |
