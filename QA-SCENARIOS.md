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

## RASP apps

The Apps section of `/dashboard/rasp`, read through mycroft's
`api/organizations/<id>/rasp/` pass-through. Every scenario needs an
organization with `features.rasp`.

| Scenario                             | How to get there                                                                                   | Expected                                                                                                  |
| ------------------------------------ | -------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| RASP alone still reaches home        | An organization whose only product besides Appknox is RASP, open `/`                               | The home page with the RASP card, not a redirect to projects                                              |
| Unknown is not zero                  | `/dashboard/rasp/apps` on today's rasp-api, which sends no build, policy or detections in the list | Those columns read "—"; an app with seven quiet days reads 0                                              |
| One app, two platforms               | The same package protected for Android and for iOS                                                 | Two rows; both open the same app page, whose address carries only the package                             |
| The list is shareable                | Search, pick a platform, turn the page, then refresh or send the address                           | The same search, filters and page; changing the search or a filter returns to the first page              |
| Nothing matches                      | Search the apps for a name none has                                                                | "No results found", "Showing 0 of N apps" and "Clear filter", which brings every app back                 |
| No apps yet                          | `/dashboard/rasp/apps` on an organization that protects none                                       | "Protect an App", without a search, filters or page bar                                                   |
| The list holds still                 | `/dashboard/rasp/apps` with the network throttled                                                  | Real headings over five placeholder rows, and nothing moves when the apps arrive                          |
| Refusals are quoted                  | Any RASP read the member's role lacks the scope for                                                | "Something refused." with the status, the `reason` and the sentence rasp-api sent                         |
| Protect needs `enrollments:write`    | A member without it, `/dashboard/rasp/apps`                                                        | No "Protect an app" in the top bar; on `/dashboard/rasp/apps/protect` a notice, and Start build disabled  |
| A retried upload is the same build   | Start a build, let it fail on the network, press Start build again                                 | Both requests carry the same `X-Idempotency-Key`; changing the file, app, profile or mode draws a new key |
| A build survives a refresh           | Start a build, reload the page                                                                     | The address carries `?build=`, and the page resumes polling that build                                    |
| A licence refusal names its verdict  | Start a build on a tenant whose licence expired                                                    | The error reads `license_expired — <sentence>`                                                            |
| A build behind its profile is marked | A build pinned to a profile revision older than the profile's now                                  | "behind: the profile moved past this artefact" beside the profile                                         |

## RASP app details

One app's page, `/dashboard/rasp/apps/<app>`: its Overview, Builds and Threats
tabs. Every scenario needs an organization with `features.rasp`.

| Scenario                               | How to get there                             | Expected                                                                                                             |
| -------------------------------------- | -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| An expired license stops new builds    | An app whose license has ended               | "Protect new build" is disabled and says why; the Overview names the date and shows "No telemetry", not empty charts |
| An SDK app gets no wrapper build       | An app that integrated the SDK               | "Change protections" opens its policy; the Builds tab says its builds are not reported yet                           |
| A rollout is under way                 | A policy at 10%                              | The Overview says how far it reached and links to the policy                                                         |
| Added size is judged                   | A wrapped build that grew by more than 5 MB  | A red bar that says it is over the budget; amber from 85% of it                                                      |
| What is not measured is said           | Any wrapped app                              | "Cold start: not measured yet.", never 0                                                                             |
| A link opens a build                   | Open a build, copy the address, open it anew | The same filter, page and open drawer                                                                                |
| A failed build has nothing to download | A failed build's drawer                      | What the wrapper said, and no download                                                                               |
| The newest good build is marked        | A failed build after a good one              | "Latest" stays on the good one                                                                                       |

## RASP threats

Threat Center, `/dashboard/rasp/threats`: the Overview, Events and Devices tabs.
Every scenario needs an organization with `features.rasp`.

| Scenario                                | How to get there                                                       | Expected                                                                                            |
| --------------------------------------- | ---------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| An app's Threats tab is Threat Center's | An app's page, its Threats tab                                         | Only that app's events and devices, without an App column, and without the App and Platform filters |
| A link reproduces the investigation     | Choose a range, filters and an event, copy the address, open it anew   | The same tab, range, filters and open drawer                                                        |
| The tabs share their filters            | Narrow the Overview to an app and 24 h, open Events                    | Events of that app in the last 24 hours                                                             |
| A filter change starts over             | Go to the next page, then change a filter                              | The address drops `offset` and `until`, and the first page of the new filters is shown              |
| New events move no row                  | Go to page two while events arrive                                     | The page is read with the `until` of page one                                                       |
| A card fails alone                      | One of the Overview's reads answers 500                                | That card says so and offers a retry; the others are drawn                                          |
| What no phone reports is not a zero     | Protection health with an organization of today                        | "Not known" and why, never 0                                                                        |
| An empty list says why                  | No events in range, or none for the filters                            | A longer range is suggested, or "Clear filters" is offered                                          |
| An event leads to its device            | Open an event, "View device"                                           | The same drawer shows the device; closing it returns the focus to the row                           |
| A block is a request                    | A device's drawer, "Request block", as a member who may write installs | The approval it opened, for a different member to decide; the device is not blocked yet             |

## RASP installs

The Installs section of `/dashboard/rasp`: the Installs, Quarantine and Health
tabs. Every scenario needs an organization with `features.rasp`.

| Scenario                                 | How to get there                                                    | Expected                                                                                      |
| ---------------------------------------- | ------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Revoking needs `installs:write`          | A member without it (the security or reader role), the Installs tab | No Revoke or Restore button on any row                                                        |
| A revocation waits for a second approver | An operator, Revoke on a registered install                         | "Request <id> is waiting in Approvals", a link to Approvals; the install's state is unchanged |
| A refused request is quoted              | Revoke on a tenant that refuses it                                  | "The request was refused." with `reason — sentence` as rasp-api sent it                       |
| The state filter is the server's         | Choose Revoked in State                                             | The installs are read with `state=revoked`, from the first page, and the total is the state's |
| Paging past 200                          | A tenant with more than 200 installs, Next page                     | The installs are read with `offset=200`; First page returns to the start                      |
| An unscored install is not safe          | An install the risk read does not name                              | A dash in Risk, never 0                                                                       |
| The quarantined tile leads to the clones | Apps, the Quarantined installs tile's link                          | `/dashboard/rasp/installs/quarantine`                                                         |
| Refusal counts survive any summary name  | A summary answering `counts`, `byReason` or `reasons`               | The same By reason breakdown and the same total                                               |
| A silent install is not unprotected      | The Health tab                                                      | The note says protection keeps running on the device                                          |
| Readiness is checked                     | The Health tab on a tenant without a policy signing key             | Readiness reads "Not ready" and the signing key "pending"                                     |

## RASP integrations

The Integrations page of `/dashboard/rasp/integrations`, the webhooks under
`/webhooks`, and a page for Splunk and for each webhook. Every scenario needs an
organization with `features.rasp`.

| Scenario                         | How to get there                                          | Expected                                                                                           |
| -------------------------------- | --------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Changes need `integration:write` | A member without it                                       | Pages, deliveries and the sample open; no Connect, Add, Edit, test, menu or Resend                 |
| A refused token connects nothing | Connect Splunk with a wrong token, Save and proceed       | Step 1 stays, "Splunk refused the token (403)"; nothing is listed as connected                     |
| Back and Cancel save nothing     | Connect Splunk, reach step 2, then Back or Cancel         | Back keeps what was typed; Cancel closes, and Splunk is not connected                              |
| A secret is shown once           | Add webhook, or Rotate secret                             | The secret, with Copy; Escape and a click outside keep the panel; after Done it is nowhere         |
| The token is asked for again     | Edit Splunk, change the address only                      | "Enter the token again, because the address changed"; with the same address an empty token is kept |
| A failing integration says why   | A receiver that answers 503 to every event                | Failing, since when, "Answered 503", and View failed opens Deliveries with Failed chosen           |
| A pause can be taken back        | Menu, Pause, then Undo within six seconds                 | Paused with who and when, then active again; no test event can be sent while paused                |
| Failed events are sent again     | Deliveries, Resend failed events, with more than one page | Every failed event is waiting again, not only those of the page                                    |
| An old integration stays listed  | An organization with a Slack or Kafka integration         | It is under "Added in the old console", where it can be paused and deleted                         |

## RASP reports

The Reports page of `/dashboard/rasp/reports`, and the page of one report.
Every scenario needs an organization with `features.rasp`. rasp-api emails no
report yet, and both pages say so.

| Scenario                      | How to get there                                                      | Expected                                                                       |
| ----------------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| A new report opens            | Schedule report, fill in the form                                     | Its own page, with the latest period that ended                                |
| The time zone is the member's | Schedule report on a computer set to another zone                     | The Time label names that zone; an edited report keeps the zone it has         |
| A pasted list of addresses    | Paste addresses split by spaces, commas or semicolons into Recipients | One chip each, repeats dropped                                                 |
| A name that is taken          | Schedule a second report under the name of the first, in capitals     | "A report with this name already exists" under Name; nothing filled in is lost |
| Two people edit one report    | Open Edit in two windows, save both                                   | The second says that someone else changed the report                           |
| A deleted report comes back   | Delete report, then Undo within six seconds                           | The report is listed again with its schedule                                   |
| A download changes nothing    | Open a report, Download CSV                                           | A CSV named after the report; the request carries the Authorization header     |
| Changes need `policy:write`   | A member without it                                                   | Reports open and download; no Schedule, Edit or menu                           |

## RASP assistant

The Assistant section of `/dashboard/rasp`. Every scenario needs an
organization with `features.rasp`.

| Scenario                              | How to get there                                         | Expected                                                                                   |
| ------------------------------------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Asked in English in either language   | Switch the account to Japanese, ask a suggested question | The request carries `locale: "en"`; the answer is in English                               |
| A role without events or evals        | A member with neither `events:read` nor `eval:read`      | "Your role cannot read assistant aggregates." and no prompt                                |
| Evals only for `eval:read`            | A member with `events:read` but not `eval:read`          | Two suggestions; a typed eval question is met with "Your role cannot read that aggregate." |
| Out-of-scope questions are never sent | Type "Show me the card payments made on that device"     | The sentence naming the three questions; no request leaves the page                        |
| An inconsistent answer is refused     | An answer whose table disagrees with its chart           | "The aggregate answer could not be loaded." with `Assistant response is invalid`           |
| A new chat drops a late answer        | Ask, then New chat before the answer arrives             | The welcome stays; the late answer never appears                                           |

## RASP settings

The Settings section of `/dashboard/rasp`: SDK enrollment, Licensing, Audit
log and Evaluations. Every scenario needs an organization with `features.rasp`.

| Scenario                              | How to get there                                                     | Expected                                                                                     |
| ------------------------------------- | -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| iOS cannot be enrolled                | `/dashboard/rasp/settings` as an owner or admin                      | Android chosen; iOS disabled with "iOS SDK enrollment is not available yet…"                 |
| Enrolling needs `enrollments:write`   | A member, `/dashboard/rasp/settings`                                 | The releases list only, and the line naming the scope; no form                               |
| A declared release is not verified    | Register a release with valid digests                                | "Enrollment enr_… created. The release remains declared, not independently verified."        |
| Licensing through mycroft is refused  | Any member, `/dashboard/rasp/settings/licensing`                     | Mycroft grants no `licence:*` scope, so the ledger and keys quote the 403; figures "unknown" |
| Revoking asks first                   | A role with `licence:revoke`, Revoke on an active row                | The question naming the app and platform; the ledger reads again after confirming            |
| Four-eyes record needs `policy:write` | A member, `/dashboard/rasp/settings/audit`                           | The audit log only; an owner or admin also sees the approvals record                         |
| Audit filters are local               | Filter the audit log by action                                       | "Showing N of the 200 newest entries loaded."; no new request                                |
| Evaluations need `eval:read`          | An owner or admin (operator), `/dashboard/rasp/settings/evaluations` | rasp-api grants `eval:read` to readers only, so an operator sees the refusal quoted          |
| The chosen case is the one shown      | Open a run, choose a case                                            | That case's button is pressed and its detail is the same case                                |

## RASP policy

The Policy section of `/dashboard/rasp`: Policy, Messages and Default for new
apps. Every scenario needs an organization with `features.rasp`.

| Scenario                              | How to get there                                            | Expected                                                                                           |
| ------------------------------------- | ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| An app's Policy tab opens on that app | An app, its Policy tab                                      | `/dashboard/rasp/policy?app=<id>` with that app chosen; Messages keeps `?app=`                     |
| One category open                     | `/dashboard/rasp/policy`                                    | Every category collapsed to a row with Closed, Blocked, Warned and Monitoring counts but the first |
| No live policy is not an error        | An app nothing was ever published for                       | Live policy "—" and "It keeps its built-in local policy."                                          |
| Drafting needs `policy:write`         | A member (reader)                                           | The policy, a read-only notice, every rule control and the request disabled                        |
| A request opens an approval           | Set a reaction, Request approval                            | The preview first; then "Approval opened (xxxxxxxx…)" and the request in Approvals                 |
| A missing message key stops the draft | Name a key the app's table lacks, Request approval          | "Refused: message_key_absent — …"; no approval opened                                              |
| The fallback is counted per locale    | Messages, on an app whose policy names a key a locale lacks | The fallback preview names that locale with its count                                              |
| A bad key is never sent               | Messages, type `Bank Warn` as a key                         | Save stays disabled                                                                                |
| Only monitor baselines are offered    | Default for new apps, as an owner or admin                  | Profiles that react to anything are left out of the choice                                         |

## RASP approvals

`/dashboard/rasp/approvals`, the four-eyes inbox. Every scenario needs an
organization with `features.rasp`.

| Scenario                         | How to get there                                    | Expected                                                                        |
| -------------------------------- | --------------------------------------------------- | ------------------------------------------------------------------------------- |
| Your own request cannot be yours | Request a policy, open Approvals as the same person | Approve disabled, "You requested this. A different operator must decide it."    |
| A second operator approves       | Another owner or admin opens Approvals              | Approve enabled; after it the request moves to Decided, approved                |
| A kill switch leaves protection  | A pending `kill_switch.block` request               | The line saying the device keeps its last signed policy and protection stays on |
| Reading needs `policy:write`     | A member (reader)                                   | The notice naming the scope, and rasp-api's 403 quoted                          |
| The inbox refreshes itself       | Keep it open while another operator requests        | The request appears within 15 s                                                 |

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
