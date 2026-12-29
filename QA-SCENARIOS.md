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

## Project listing

React draws the screen inside irene's own `/dashboard/projects` route, so the
address stays Ember's and the chrome around it is irene's. Run `pnpm build:embed`
and then `pnpm start-both`, and open `http://localhost:4200/dashboard/projects`.
A hard reload picks up a rebuilt stylesheet.

The listing holds no state in the URL, so a filter or a page is reached by
working the controls rather than by opening an address.

| Scenario                           | How to get there                                                      | Expected                                                                               |
| ---------------------------------- | --------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| First paint                        | Open the page                                                         | irene's own placeholder, then the listing in its place, never two placeholders at once |
| No projects at all                 | An organization whose project count is zero                           | The empty state alone: no search, no filters, no view toggle                           |
| Card view                          | Press the cards toggle                                                | A card per project, each with its findings ring, the three scan rows, and the tags     |
| Table view                         | Press the list toggle                                                 | The default columns, the file id column pinned to the left                             |
| View survives a reload             | Switch view, reload                                                   | The same view, read back from `irene:project-view-type`                                |
| Search                             | Type three characters of a package name                               | One request after the typing stops; two characters leave the listing as it was         |
| Clear the search                   | Press the clear mark in the field                                     | The field empties and the whole listing comes back                                     |
| Platform filter                    | Pick Android, then All                                                | Narrowed, then widened; the results line follows                                       |
| Team filter                        | Open Team, pick one                                                   | Narrowed to that team; All appears only once a team exists to narrow to                |
| Team search                        | Type in the team panel, then clear it                                 | The panel narrows, then widens, and clearing puts the filter back to All               |
| Scan type                          | Pick each of static, dynamic and API                                  | Narrowed to each; Manual is offered only where the organization has it                 |
| Sort                               | Pick each of the six orders                                           | The listing reorders; the trigger reads the order chosen                               |
| Clear the filters                  | Set two filters, press the clear control                              | All of them reset, one request, and the results line goes                              |
| Pagination                         | Page forward, then change the page size                               | The rows change, the count follows, and the previous page is still cached              |
| A project with no upload           | An organization holding a project nothing was uploaded to             | The row draws with no name, no icon and no scan marks, and the menu is withheld        |
| A file that is no longer active    | A project whose last upload was deactivated                           | The mark beside the file id, and its tooltip                                           |
| Findings a reviewer passed by hand | A file with an overridden passed count                                | The mark on the passed row of the card's ring, and its tooltip                         |
| Live recount                       | Leave the page open while a scan finishes                             | The counts change in place, with no reload and no new request for the listing          |
| A new upload                       | Upload an app in another tab                                          | The listing reads itself again once the upload reaches analysis                        |
| Columns, hidden and shown          | Open Manage Columns, turn one off, apply                              | The column goes; the three fixed ones cannot be turned off                             |
| Columns, reordered                 | Drag a row in the manager, apply                                      | The table draws them in the new order; the file id column stays leftmost               |
| Columns, reset                     | Change several, press Reset, apply                                    | Back to the default set and order                                                      |
| Columns survive a reload           | Apply a set, reload                                                   | The same set, read back from `irene:project-list-columns`                              |
| A stale stored set                 | Put a blob of the wrong shape in `irene:project-list-columns`, reload | The default columns, with nothing thrown                                               |
| A wide table                       | Narrow the window until the table scrolls                             | An edge fades in at either side while there is more table beyond it                    |
| Open a project                     | Press a row, then a card                                              | irene's own file page, reached through the host, with the address Ember's              |
| Open in a tab of its own           | Hold the platform modifier and press a row                            | A new tab; the host is not asked to navigate                                           |
| Keyboard                           | Reach a row by Tab and press Enter                                    | The same page as pressing it                                                           |
| The request is refused             | An organization the account cannot see                                | The failure state, not an empty listing                                                |
| Language                           | Switch to Japanese below the listing                                  | Headings, filter labels and the results line follow                                    |

## Project settings

React draws the header and all four tabs inside irene's own
`/dashboard/project/:projectId/settings` routes, and the two DAST scenario
screens inside their own routes beside them. Run `pnpm build:embed` and then
`pnpm start-both`, and open
`http://localhost:4200/dashboard/project/<id>/settings`. A hard reload picks up a
rebuilt stylesheet.

| Scenario                                 | How to get there                                       | Expected                                                                              |
| ---------------------------------------- | ------------------------------------------------------ | ------------------------------------------------------------------------------------- |
| First paint                              | Open the page                                          | irene's own placeholder, then the screen in its place, never two placeholders at once |
| The project header                       | Open the page                                          | The package name, `Project ID - <id>`, the last upload's icon and the platform mark   |
| The trail                                | Open the page from the listing                         | All Projects, then `Settings (<package name>)`; the first step returns to the listing |
| Move to the analysis tab                 | Press Analysis                                         | The analysis tab is drawn here; the address becomes it and Back returns to General    |
| Move to the integrations tab             | Press Integrations                                     | The integrations tab is drawn here; the address becomes it and Back returns here      |
| Move to the DAST Automation tab          | Press DAST Automation                                  | The tab is drawn here; the address becomes it and Back returns here                   |
| Open a tab in a tab of its own           | Hold the platform modifier and press Integrations      | A new tab at that address; this screen stays as it was                                |
| DAST Automation on an enterprise install | A deployment whose configuration reports `enterprise`  | The tab is withheld; the other three stand                                            |
| DAST Automation withheld as an upsell    | An organization with the DAST upsell hidden            | The same                                                                              |
| Set a proxy                              | Type a host and a port, press Save                     | Saved, and the proxy holds over a reload                                              |
| The enable switch appears                | Type a valid host and port, save nothing               | The switch appears under the fields before anything is saved                          |
| Turn the proxy on and off                | Work the switch                                        | A notice reading `Proxy turned ON` or `OFF`, and the state holds over a reload        |
| A port out of range                      | Type a host and `70000`, press Save                    | `Port must be in the range 1 - 65535`, and nothing is sent                            |
| Half a proxy                             | Type a host, leave the port empty, press Save          | `Port can't be empty`, and nothing is sent                                            |
| Clear the proxy                          | Empty both fields, press Save                          | One `DELETE`, the fields stay empty and the switch goes                               |
| Add a URL filter                         | Type a bare host, press Add Filter                     | The host joins the table, and the held filters are sent with it                       |
| A filter that is not a host              | Type `https://api.test/users`, press Add Filter        | `is an invalid URL`, and nothing is sent                                              |
| A filter already held                    | Type a host the table shows, press Add Filter          | `URL already exists`, and nothing is sent                                             |
| Remove a URL filter                      | Press the bin on a row, confirm                        | The row goes, and the remaining hosts are sent                                        |
| API scan automation withheld             | An organization without `automated_apiscan`            | The block is absent, and the rule above it with it                                    |
| API scan automation turned               | An organization with the feature; work the switch      | `API scan automation settings updated`, and the state holds over a reload             |
| Teams, none                              | A project no team has access to                        | The empty panel with its illustration                                                 |
| Teams, listed                            | A project with teams                                   | A row per team: its name as a link, and how many people are in it                     |
| Open a team                              | Press a team's name                                    | irene's organization team list, narrowed to that team                                 |
| Change a team's access                   | Work the Edit Access box                               | `Permission changed`, written to `/teams/<team>/projects/<project>`                   |
| Remove a team                            | Press the bin, confirm                                 | `Team removed`, and the row goes                                                      |
| Teams as a member                        | An account that does not administer the organization   | No Add Team control, no Edit Access column and no bin                                 |
| Collaborators as a member                | An account that does not administer the organization   | No Add Collaborator control, no Edit Access column and no bin                         |
| Add a team                               | Press Add Team, pick one                               | `Project added to the team`, and the team joins the table below                       |
| Add a team, none left                    | A project every team already has                       | The empty panel inside the drawer                                                     |
| Search in the add-team drawer            | Type, then press the clear mark                        | The list narrows after the typing stops, then widens again                            |
| Collaborators, none                      | A project nobody has access to directly                | The empty panel with its illustration                                                 |
| Collaborators, listed                    | A project with collaborators                           | A row per person: their name and their address                                        |
| Change a collaborator's access           | Work the Edit Access box                               | The box moves at once, then `Permission changed`                                      |
| An access change refused                 | An account the server refuses the change from          | The box returns to where it was and the refusal is reported                           |
| Remove a collaborator                    | Press the bin, confirm                                 | `Collaborator removed`, and the row goes                                              |
| Add a collaborator                       | Press Add Collaborator, pick someone                   | `Collaborator added to project`, and they join the table below                        |
| Add someone who already has access       | Pick a person the table already shows                  | Accepted and nothing changes; the members list has no filter for them                 |
| Pagination                               | A project with more teams or collaborators than a page | The rows change, the count follows, and the page size can be changed                  |
| The request is refused                   | A project the account cannot administer                | The refusal is reported; the rest of the screen stands                                |
| An unmigrated address                    | Open `/dashboard/project` with no project named        | The reader is returned to the listing                                                 |
| Language                                 | Switch to Japanese                                     | Headings, labels and notices follow; the three proxy validation messages stay English |

### Analysis tab

Open `http://localhost:4200/dashboard/project/<id>/settings/analysis`, or press
Analysis on the strip.

| Scenario                             | How to get there                                           | Expected                                                                             |
| ------------------------------------ | ---------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| KnoxIQ preference withheld           | An organization without the `knoxiq` AI feature            | The block is absent, and the rule under it with it                                   |
| KnoxIQ preference set                | An organization with KnoxIQ; pick Manual                   | `Successfully saved the preferences`, and the choice holds over a reload             |
| Untested analysis turned             | Work the Show/Hide Untested Analysis switch                | `Successfully saved the preferences`; the project is re-read and the switch holds    |
| Regulatory preference inherited      | A profile that sets none of its own                        | Eight plain boxes, each ticked as the organization has it                            |
| Regulatory preference set            | Tick PCI DSS                                               | `PCI-DSS preference set to SHOW`, and the box is outlined with a clear control       |
| Regulatory preference cleared        | Press the clear mark on an outlined box                    | `Reset preference to default`, the outline goes and the organization's answer stands |
| Regulatory preference refused        | A profile the account cannot write to                      | The refusal is reported and the box returns to what the server holds                 |
| Email notifications, none            | A profile with no addresses                                | The field, the Add Email control and no chips                                        |
| Add an address                       | Type one, press Add Email                                  | `<address> added successfully`, and it joins the chips                               |
| Add something that is not an address | Type `not-an-address`, press Add Email                     | `Please enter a valid email address`, and nothing is sent                            |
| Add an address already held          | Type one the chips show, press Add Email                   | `Email already added.`, and nothing is sent                                          |
| Remove an address                    | Press the cross on a chip                                  | `Email deleted`, and the chip goes                                                   |
| The address list is refused          | A profile the account cannot read                          | `Problem while fetching notification emails`; the rest of the tab stands             |
| Report preference, manual withheld   | A project that cannot be scanned by hand                   | The Manual Scan line is absent                                                       |
| Report preference, KnoxIQ withheld   | An organization without the `knoxiq` AI feature            | The Include Vulnerabilities which need review line is absent                         |
| Report preference ticked             | Tick API Scan                                              | A spinner beside it, then the whole set is sent and the tick holds over a reload     |
| Overridden severities withheld       | An account that does not administer the organization       | The block is absent                                                                  |
| Overridden severities listed         | An admin account                                           | The warning panel, then a row per vulnerability with its name and its action         |
| A retired vulnerability              | A catalogue entry whose `is_active` is false               | The name is greyed, marked Deprecated, and its control is a disabled lock            |
| Override a severity                  | Press the pencil, pick High, type a reason, press Save     | The confirmation panel, and the row shows a High tag with the override marker        |
| Save without a reason                | Pick a severity, leave the reason empty                    | Save stays held; typing a reason releases it                                         |
| Ignore a vulnerability               | Pick Ignore Vulnerability                                  | The note under the selects saying the severity becomes Passed                        |
| Read an existing override            | Press the control on an overridden row                     | Override Details: what it was set to, for which analyses, the reason, who and when   |
| Edit an existing override            | Press Edit on the details, change the severity, press Save | The drawer returns to the details, showing what was saved                            |
| Clear an override                    | Press Reset Override, then Yes                             | The reset confirmation, and the row's tag goes                                       |
| Leave the reset confirmation         | Press Reset Override, then Cancel                          | The details again, unchanged                                                         |
| Walk back out of the form            | Press Edit, then the back arrow                            | The details again, unchanged                                                         |
| Pagination                           | A catalogue longer than one page                           | The rows change, the count follows, and the page size can be changed                 |
| An override is refused               | A profile the account cannot write to                      | The refusal is reported and the drawer stays on the form                             |
| The browser tab's name               | Open General, press Analysis                               | The tab keeps naming General Setting until the page is reloaded (a recorded gap)     |
| Language                             | Switch to Japanese                                         | Headings, labels and notices follow                                                  |

### Integrations tab

Open `http://localhost:4200/dashboard/project/<id>/settings/integrations`, or
press Integrations on the strip.

| Scenario                          | How to get there                                    | Expected                                                                          |
| --------------------------------- | --------------------------------------------------- | --------------------------------------------------------------------------------- |
| Nothing connected                 | An organization with no integration set up          | A card per service, each saying it is not integrated and pointing at org settings |
| The org settings link             | Press the link on an unconnected card               | irene's organization integrations page opens                                      |
| Jira, no project chosen           | Jira connected, nothing picked for this project     | The search field and the project list, with the risk threshold hidden             |
| Pick a Jira project               | Search, pick one, press the confirm control         | The chosen project with its key, and the risk threshold select beside it          |
| Jira with no projects at all      | A Jira account the token can read no projects from  | The empty panel inside the picker, not a blank list                               |
| Change the Jira risk threshold    | Work the threshold select                           | The threshold is saved and holds over a reload                                    |
| Disconnect Jira from this project | Press the bin, confirm                              | The project is released and the picker returns                                    |
| The integration vanished mid-save | Save against a project the server has since dropped | The panel closes and the list is read again                                       |
| GitHub, no repository chosen      | GitHub connected, nothing picked                    | The repository search and list                                                    |
| Pick a GitHub repository          | Search, pick one, confirm                           | The repository with its owner, and the risk threshold select                      |
| ServiceNow, Splunk, Slack         | Each connected at the organization                  | A threshold select per service, saved on change                                   |
| A service the organization lacks  | An organization without that integration            | The card stands and names what is missing                                         |
| The request is refused            | A project the account cannot administer             | The refusal is reported; the other cards stand                                    |
| Language                          | Switch to Japanese                                  | Card titles, thresholds and notices follow                                        |

### DAST Automation tab

Open `http://localhost:4200/dashboard/project/<id>/settings/dast-automation`, or
press DAST Automation on the strip. The tab is withheld entirely on an
enterprise install and for an organization with the upsell hidden.

| Scenario                          | How to get there                                         | Expected                                                                     |
| --------------------------------- | -------------------------------------------------------- | ---------------------------------------------------------------------------- |
| The upsell                        | An organization without automated DAST                   | The upsell panel and a request control, with no settings below it            |
| Request automated DAST            | Press the request control                                | The request is sent, the control is spent, and it stays spent over a reload  |
| Automation off                    | An organization with the feature, automation not enabled | The enable switch alone; the scan window, devices and scenarios are withheld |
| Turn automation on                | Work the switch                                          | The scan window, device preferences and the scenario list appear             |
| Scan window, every day            | Pick the all-days option                                 | One start and end time applies to all seven days                             |
| Scan window, per day              | Pick the per-day option                                  | A start and end per day, each saved on change                                |
| Timezone                          | Open the timezone select, type to narrow                 | Zones with their current offsets; the choice holds over a reload             |
| Device preference, any device     | Pick the any-device option                               | The specific-device list is withheld                                         |
| Device preference, a named device | Pick a platform version and a device                     | The choice is saved and holds over a reload                                  |
| No devices available              | An organization whose device list is empty               | The empty panel inside the select                                            |
| Scenarios, none                   | A project with no scenarios                              | The empty panel and the add control                                          |
| Add a scenario                    | Press Add Scenario, name it, pick a type                 | The scenario joins the list and opens                                        |
| Turn a scenario on and off        | Work a row's switch                                      | The state is saved and holds over a reload                                   |
| Open a v1 scenario                | Press a row in the first-generation list                 | The scan parameter screen, with the trail reading Settings then the scenario |
| Open a v2 scenario                | Press a row in the second-generation list                | The steps screen, with the same trail                                        |
| The request is refused            | A project the account cannot administer                  | The refusal is reported; the rest of the tab stands                          |
| Language                          | Switch to Japanese                                       | Headings, labels and notices follow                                          |

### DAST scenario, first generation

Open
`http://localhost:4200/dashboard/project/<id>/settings/dast-automation-scenario/<scenarioId>`,
or press a row in the first-generation list.

| Scenario               | How to get there                          | Expected                                                              |
| ---------------------- | ----------------------------------------- | --------------------------------------------------------------------- |
| First paint            | Open the page                             | No tab strip and no project card at any point, only the scenario      |
| The trail              | Open from the tab                         | All Projects, Settings (<package name>), then the scenario            |
| No parameters          | A scenario with none                      | The empty panel and the add form                                      |
| Add a parameter        | Type a type and a value, press Add        | The parameter joins the list                                          |
| Add with a field empty | Leave either field empty, press Add       | Add stays held                                                        |
| A type already held    | Type one the list shows, press Add        | The server's refusal is shown on the type field                       |
| Edit a parameter       | Press a value, change it, leave the field | The change is saved; the field keeps focus while it is being typed in |
| Mask a parameter       | Press the mask control, confirm           | The value is masked and cannot be read back                           |
| Delete a parameter     | Press the bin, confirm                    | The row goes                                                          |
| Delete the scenario    | Press the scenario's bin, confirm         | The reader is returned to the DAST Automation tab                     |
| The request is refused | A project the account cannot administer   | The refusal is reported; the list stands                              |
| Language               | Switch to Japanese                        | Headings, labels and notices follow                                   |

### DAST scenario, second generation

Open
`http://localhost:4200/dashboard/project/<id>/settings/dast-automation-scenario-v2/<scenarioId>`,
or press a row in the second-generation list.

| Scenario                        | How to get there                              | Expected                                                                       |
| ------------------------------- | --------------------------------------------- | ------------------------------------------------------------------------------ |
| First paint                     | Open the page                                 | No tab strip and no project card at any point                                  |
| No steps                        | A scenario with none                          | The empty panel and the add-steps control                                      |
| Add a step                      | Open the add-steps popover, pick an action    | A row with that action, numbered after the last                                |
| Every action                    | Add one of each of the eight actions          | Tap, Long Press, Enter Text, Select, Check, Swipe, Wait and Fetch OTP          |
| The step limit                  | Add ten steps                                 | The add control is held at ten                                                 |
| Reorder steps                   | Drag a row by its handle                      | The rows renumber as they land                                                 |
| Delete a step                   | Press a row's bin                             | The row goes and the rest renumber                                             |
| A secure value                  | Mark a step's value secure                    | The value is masked in the field and sent as secure                            |
| Swipe direction                 | Add a Swipe step                              | The value cell is a direction select, not a text field                         |
| Check step                      | Add a Check step                              | The value cell offers checked and unchecked                                    |
| Wait step                       | Add a Wait step                               | A number and a unit                                                            |
| Fetch OTP, an app               | Add a Fetch OTP step, pick an app             | Only the apps that platform has                                                |
| Fetch OTP, another app          | Pick the other-app option                     | A field for the app's own identifier                                           |
| Fetch OTP, an authenticator key | Pick the authenticator-key option             | A key field that refuses anything but base32                                   |
| Login scenario, roles           | A login scenario                              | A role per set of steps, up to three                                           |
| Add a role                      | Press the add-role control                    | A named role with its own steps                                                |
| The role limit                  | Add three roles                               | The add-role control is held at three                                          |
| Delete a role                   | Press a role's bin                            | The role and its steps go                                                      |
| The worked example              | Press the example control on a login scenario | A drawer showing five fixed steps, read only                                   |
| Save                            | Change anything, press Save                   | The scenario is saved and the draft starts again from what the server returned |
| Save with a field empty         | Leave a value empty, press Save               | The field is marked and nothing is sent                                        |
| Nothing to save                 | Open and press Save without changing anything | Save is held while the draft matches the server                                |
| Delete the scenario             | Press the scenario's bin, confirm             | The reader is returned to the DAST Automation tab                              |
| The request is refused          | A project the account cannot administer       | The refusal is reported; the draft is kept                                     |
| Language                        | Switch to Japanese                            | Headings, actions and notices follow                                           |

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
