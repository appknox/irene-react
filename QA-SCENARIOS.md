# QA scenarios

Everything built and verified since the React migration started, by screen.
Updated at the end of each milestone.

Some states are hard to produce against a real backend (a held request, a 429, a
spent invitation). Those are exercised with MSW scenarios named in the URL —
`?mock=oidc:consent`. They run in development only, answer nothing but the
endpoints the scenario names, and leave everything else to the real API. They
are added while a milestone is tested and removed once it is signed off, so ask
for the ones a table names to be restored when you need them.

The SBOM (SCA) screens were ported from irene 25.16.1, commit `68354d1df`; compare
them against that version.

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

## SBOM scan reports

The scan report drawer opens from the SBOM apps list, an app's scans and a scan's details. No `?mock=` scenarios exist for it; the rows need an account with the SBOM feature and a scan.

| Scenario                 | How to get there                                                     | Expected                                                                                             |
| ------------------------ | -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Completed report         | Open the report drawer on a scan whose SBOM report is built          | SBOM PDF row with its password, a copy button and a download button; CycloneDX JSON row below        |
| Copy the password        | Press the copy button on a PDF row                                   | "Password Copied!" notification, password on the clipboard                                           |
| Download                 | Press download on a row                                              | The report opens in a new tab                                                                        |
| Pending or failed report | Open the drawer on a scan whose report is pending or failed          | A generate card in place of the row; pressing it starts the report and the row shows "Generating..." |
| Live progress            | Leave the drawer open while a report generates                       | "Generating..." turns into the password and download button without a reload                         |
| Reopen while generating  | Close the drawer mid-generation, reopen it after the report finished | Shows the finished report                                                                            |
| No AI components         | Open the drawer on a scan whose AI summary has no components         | No AI BoM row; it stays listed if the summary cannot be read                                         |
| No reports               | Open the drawer on a scan with no reports                            | "No SCA Report Found" with its description                                                           |
| Refused                  | Make the reports request fail                                        | An error notification and "Error: Could not load data", not "No SCA Report Found"                    |
| App details              | Open the drawer from the apps list                                   | App logo, platform, name and package name above the list                                             |

## SBOM apps list

The list at `/dashboard/sbom/apps`. No `?mock=` scenarios exist for it; the rows need an account with the SBOM feature and apps with scans in different states.

| Scenario            | How to get there                                                                                        | Expected                                                                                                                    |
| ------------------- | ------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Rows                | Open the list                                                                                           | Platform mark, logo, package name and file name, last analysed date (or "-"), status chip and a row menu                    |
| Stale scan          | Open the list with an app whose latest scan is stale                                                    | A clock beside the package name; hovering it, or reaching it with Tab, explains that the scan has stale data                |
| Open a scan         | Click a row with a latest scan                                                                          | Scan details of that app and scan                                                                                           |
| Never initiated     | Click a row with no scan                                                                                | "Never Initiated" notice; "Ok" and the close control dismiss it; the row menu is disabled                                   |
| Scan finishes       | Keep the page open while a scan runs; then again, but open the scan and press Back once it has finished | The status changes without a reload; Back shows the finished status                                                         |
| Scan by its id      | Open the list on a server that sends `latest_sb_file` without `latest_sb_file_detail`                   | A dash, then the status and date of that scan; the row opens it, and "View Report" opens its reports                        |
| Row menu            | Open the menu on an app whose latest scan completed                                                     | "Past SCA Analyses" and "View Report"; "View Report" is absent for a scan that has not completed                            |
| Report drawer       | Choose "View Report"                                                                                    | The scan report drawer with the app's details above the reports                                                             |
| Component inventory | Press "Component Search"                                                                                | The component inventory page                                                                                                |
| Platform filter     | Choose Android or iOS                                                                                   | Only that platform's apps, the first page, `app_platform` in the address and a "Clear Filter" button                        |
| Clear filter        | Press "Clear Filter"                                                                                    | Every platform again and the button is gone                                                                                 |
| Search              | Type in the search box and stop                                                                         | After half a second the list narrows to the first page and `app_query` is in the address                                    |
| Clear search        | Press the cross in the search box                                                                       | The list is searched again at once                                                                                          |
| Pages               | Use "Next" and the "Records per page" select                                                            | The offset and limit are in the address; changing the page size returns to the first page                                   |
| Shared link         | Open `/dashboard/sbom/apps?app_platform=1&app_query=foo&app_limit=25`                                   | The platform, search box, page size and rows match the address                                                              |
| Empty               | Open the list on an account with no SBOM apps                                                           | "No SCA Applications" with its description, and no pagination bar                                                           |
| Refused             | Make the list request fail                                                                              | An error notification with the server's reason, and "Error: Could not load data" in place of the rows, never the empty text |
| Refused later page  | With several pages of apps, make only the second one fail and press "Next"                              | "Error: Could not load data" with the pages still there: "Previous" brings the first page back                              |
| Rate-limited        | Answer the list with a 429                                                                              | The countdown and "Error: Could not load data", with no second notification                                                 |

## SBOM apps embed

The apps list drawn inside irene's own `/dashboard/sbom/apps` route, checked on `pnpm startprod` with an account that has the SBOM feature and apps with scans.

| Scenario                          | How to get there                                                                                                 | Expected                                                                                                      |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Open                              | Open `/dashboard/sbom/apps`                                                                                      | The Ember placeholder, then the React list with no second loader; the tab reads "Apps \| SCA"                 |
| Filter                            | Choose a platform, type a search, go to page 2                                                                   | The address carries `app_platform`, `app_query`, `app_offset`; no history entries are added                   |
| Open a scan                       | Click a row with a latest scan                                                                                   | The React scan details page, on irene's own route (a history entry is added)                                  |
| Back                              | Press Back from the scan                                                                                         | The list with the same filters and page                                                                       |
| Row menu                          | Choose "Past SCA Analyses", then Back; press "Component Search"                                                  | Past analyses and the component inventory open; Back returns to the list                                      |
| Reload                            | Hard-reload `/dashboard/sbom/apps?app_platform=1&app_offset=10`                                                  | The same filtered page opens, styled                                                                          |
| Root crumb                        | Filter the list, go to page 2, open a scan, then use the trail's "SCA" crumb                                     | The list opens with the platform, search, page size and page it was left with                                 |
| Root crumb after Forward          | Filter the list, open a scan, press Back, then Forward, then "SCA" in the trail; repeat with a search for `1.10` | The same filters and page                                                                                     |
| Cleared search                    | Search, open a scan, press Back, clear the search, open Projects, then "SCA" in the sidebar                      | The list opens with no search                                                                                 |
| Sidebar, list open by its address | Open `/dashboard/sbom/apps`, filter it, then press "SCA" in the sidebar                                          | The list opens again, and shows what the address says                                                         |
| Sidebar, list open by the sidebar | Open the list from the sidebar, filter it, then press "SCA" again                                                | Nothing changes; the address still names the filters shown                                                    |
| Files gone                        | With irene open on another page, block `/assets/embed/chunks/*` in the developer tools, then press "SCA"         | "Error: Could not load data" and "Retry" in place of the placeholder; unblock and press Retry: the page opens |
| Rate limited                      | Answer a request with a 429                                                                                      | The countdown shows inside irene, once for React's requests; irene's own may show a second                    |

## SBOM past analyses

An app's scans at `/dashboard/sbom/apps/:id/scans`, standalone and inside irene on `pnpm startprod`, with an account that has the SBOM feature and an app with several scans in different states. No `?mock=` scenarios exist.

| Scenario           | How to get there                                                                                                              | Expected                                                                                                                                                                                       |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Open from apps     | On the apps list, open a row's menu and choose "Past SCA Analyses"                                                            | irene's placeholder shows briefly, then the page opens on irene's own route (a history entry is added); the tab reads "App Scans \| SCA", and the trail reads "SCA / Past SCA Analyses (name)" |
| Header             | Open the page                                                                                                                 | Title, a description naming the app's last file, and a card with the app's logo, package name and platform                                                                                     |
| Rows               | Open the page                                                                                                                 | Version, version code, generated date (or "-") and a status chip per scan, and a "View Report" button                                                                                          |
| Scan finishes      | Keep the page open while a scan runs; then again, but open the scan and press Back once it has finished                       | The status changes without a reload; Back shows the finished status                                                                                                                            |
| View report        | Press "View Report" on a completed scan; check a scan that has not completed                                                  | The scan reports drawer opens and the page stays; the button is disabled for every other status                                                                                                |
| Paging             | Use "Next" and the "Records per page" select                                                                                  | `scan_offset` and `scan_limit` are in the address and no history entries are added; changing the page size returns to the first page                                                           |
| Row to scan        | Click a row                                                                                                                   | The scan details page for that scan on irene's route, and its trail reads "SCA / Past SCA Analyses (name) / scan"                                                                              |
| Page kept          | Go to page 2, open a scan, use the trail's step; then the scan's "Past SCA Analyses" button; then another app's past analyses | Page 2 both times; the other app opens at its first page                                                                                                                                       |
| Back               | Press Back from the scan                                                                                                      | The past analyses page on the same page of the list, and its trail is unchanged                                                                                                                |
| Trail              | On the page, press "SCA" in the trail                                                                                         | The apps list opens                                                                                                                                                                            |
| Reload             | Hard-reload `/dashboard/sbom/apps/:id/scans?scan_limit=25&scan_offset=25`                                                     | The same page opens, styled, with the trail                                                                                                                                                    |
| Shared link        | Open the link in a new tab                                                                                                    | The trail is built from the page's own declaration: "SCA / Past SCA Analyses (name)"                                                                                                           |
| Empty              | Open the page for an app with no scans                                                                                        | "No SCA Analyses" with its description, and no pagination bar                                                                                                                                  |
| Refused            | Make the scans request fail                                                                                                   | An error notification with the server's reason, and "Error: Could not load data" in place of the rows, never the empty text                                                                    |
| Refused later page | With several pages of scans, make only the second one fail and press "Next"                                                   | "Error: Could not load data" with the pages still there: "Previous" brings the first page back                                                                                                 |

## SBOM scan details

A scan at `/dashboard/sbom/apps/:id/scans/:file`, standalone and inside irene (see "SBOM scan details embed"). It needs an account with the SBOM feature and scans in different states, with and without reachability. No `?mock=` scenarios exist.

| Scenario              | How to get there                                                                 | Expected                                                                                                                                                                                       |
| --------------------- | -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Header                | Open a completed scan                                                            | Trail "SCA / All Components and Vulnerabilities (file name)", tab "Scan Details \| SCA", app logo, package name, platform, "Past SCA Analyses" and "View Report"; a clock icon on a stale scan |
| File summary          | Open the header's arrow                                                          | Status, generated date ("Apr 03, 2026"), version, version code and a link to the file                                                                                                          |
| Unfinished scan       | Open a pending, running or failed scan                                           | The in-progress or failed panel with a chip per stage; reachability only with a record; its error on hover                                                                                     |
| Scan finishes         | Keep a running scan open until it completes                                      | The panel gives way to the components without a reload, with the counts and badge up to date                                                                                                   |
| Reachability finishes | Open the complete list while reachability runs, search and go to page 2, wait    | The view, search and page stay; Insights opens when chosen; reopening the scan starts on Insights                                                                                              |
| Tabs                  | Open a completed scan that is not outdated                                       | SBOM and AI-BOM tabs; switching clears search, filters and offset                                                                                                                              |
| Outdated              | Open an outdated file with `?view_type=tree`                                     | An "Overview" heading, no tabs, no toolbar, the list                                                                                                                                           |
| Insights              | Open a scan whose reachability completed                                         | Insights list of reachable components, purl, counts with "+N", no view toggle; the Complete tab's badge is the total component count                                                           |
| Insights empty        | Open a scan with no findings, or one still being analysed                        | "No reachability findings" or "Reachability analysis in progress", a "View complete analysis" button and no search                                                                             |
| Complete              | Press "Complete analysis"                                                        | `tab=complete`; search, type, dependency and reachability are cleared                                                                                                                          |
| Filters               | In list view use the type, dependency and reachability headers                   | The address and list follow; "Clear Filter" removes one; ML Model is not offered                                                                                                               |
| No matches            | Search for something absent                                                      | The table head stays, "No components match" below it                                                                                                                                           |
| Row                   | Click a row on the complete list, then on insights                               | The component's overview (parent 0), or its insights page                                                                                                                                      |
| Stale address         | Open `?tab=complete` on a scan without reachability                              | `tab` is dropped, with no history entry                                                                                                                                                        |
| Shared link           | Open `?view_type=list&is_dependency=true&component_offset=25`                    | The same view, filter and page                                                                                                                                                                 |
| Refused               | Make the component list request fail                                             | "Failed to load SBOM components", and "Error: Could not load data" in place of the rows; under a search or a filter the column headings stay, so it can be taken off                           |
| Refused later page    | With several pages of components, make only the second one fail and press "Next" | "Error: Could not load data" with the pages still there: "Previous" brings the first page back                                                                                                 |

## SBOM scan details embed

The scan details drawn inside irene's own `/dashboard/sbom/apps/:id/scans/:file` route, checked on `pnpm startprod` with an account that has the SBOM feature. No `?mock=` scenarios exist. The page's own behaviour is under "SBOM scan details".

| Scenario                      | How to get there                                                                            | Expected                                                                                                             |
| ----------------------------- | ------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Open                          | Hard-reload a scan's address                                                                | irene's skeleton, then the React page with no second loader and no second trail; the tab reads "Scan Details \| SCA" |
| Filter                        | In list view search, filter and page                                                        | The address follows; no history entries are added                                                                    |
| SCA crumb, then the same scan | Press "SCA", then open the same scan again                                                  | The list opens on irene's route, and the scan opens again                                                            |
| SCA crumb, then another scan  | Press "SCA", then open a different scan                                                     | That scan, not the one just left                                                                                     |
| Past analyses crumb           | Open a scan from past analyses, then press "Past SCA Analyses (name)"                       | The step is a link and opens past analyses                                                                           |
| Past analyses button          | Press "Past SCA Analyses" in the header, then Back                                          | Past analyses, then the scan as it was left                                                                          |
| Another scan, same route      | With a scan open, open another from a notification; then press Back                         | Each time the page shows the scan the address names                                                                  |
| Component and back            | Filter the list, open a component, then use its "All Components and Vulnerabilities" crumb  | The component's page; then the list with the filters left                                                            |
| Browser Back to a component   | Open a component, use its crumb back to the scan, then press Back                           | The component page, not the apps list                                                                                |
| Back from a component         | Filter the list, open a component, press Back                                               | The scan with the same filters                                                                                       |
| Back, then Forward            | Filter the list, open a component, press Back, then Forward, then use the crumb to the scan | The list as filtered, on the same tab                                                                                |
| Changed, then left by Back    | Change a filter, press Back, then return through a component crumb                          | The view as it was when the scan was opened, not the later change                                                    |
| Quoted search                 | Search `1.10`, open a component, use its crumb back to the scan                             | The box still reads `1.10`                                                                                           |
| Refused                       | Make the scan summary request fail and reload                                               | irene's error page, as before                                                                                        |

## SBOM AI-BOM tab

The AI-BOM tab of a completed scan that is not outdated, standalone and inside irene. It needs a scan with AI components of several types, one made before AI detection with none, and a component found in more than four places. No `?mock=` scenarios exist.

| Scenario         | How to get there                                                                     | Expected                                                                                                                                                                                            |
| ---------------- | ------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Counts           | Open the AI-BOM tab                                                                  | "Total Components" and one count for each AI type the scan has; tokenizers, configs and supporting files counted as "Supporting Artifact"                                                           |
| Table            | Open the tab                                                                         | Component Name, Component Type and Purpose; without a purpose the model category, then a text for the type                                                                                          |
| Search           | Type in "Search" and stop                                                            | After half a second the list narrows from the first page; the counts do not change                                                                                                                  |
| Type filter      | Use the Component Type header, then "Clear Filter"                                   | All, ML Model, AI SDK, Cloud Endpoint, Platform Managed AI, Runtime Model Reference, Supporting Artifact; `ai_artifact_class` in the address, first page                                            |
| No matches       | Search for something absent                                                          | The table head stays, "No components found for the selected filter" below it, with pagination                                                                                                       |
| No AI components | Open the tab on a new scan without AI                                                | "No Components Found"                                                                                                                                                                               |
| Older scan       | Open the tab on a scan made before AI detection, with no AI components               | "New Feature Available. Upload your app again." in place of the counts, search and list                                                                                                             |
| Drawer           | Click a row                                                                          | Component details: type, first location, reference link, family, purpose and associated model; a field with no value is left out                                                                    |
| Locations        | Open a component found in more than four places, press "Show More", close and reopen | Four locations, then all of them; four again after reopening                                                                                                                                        |
| Reference link   | Press the link; open a component whose reference is not `http` or `https`            | A new tab; plain text, not a link                                                                                                                                                                   |
| Shared link      | Open `?is_ai_component=true&ai_artifact_class=model&component_limit=10` and reload   | The same tab, filter and page size                                                                                                                                                                  |
| Refused          | Make the component list request fail                                                 | "Failed to load SBOM components", and "Error: Could not load data" in place of the rows; under a search or a filter the column headings stay, so it can be taken off; never "New Feature Available" |

## SBOM dependency tree

The tree view of a completed scan, standalone and inside irene. It needs a scan whose dependencies go three levels deep, a parent with more than 15, and more than 25 roots. The component details page narrows the tree to one component. No `?mock=` scenarios exist.

| Scenario          | How to get there                                                                     | Expected                                                                                                                                                 |
| ----------------- | ------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tree              | Open a completed scan that is not outdated                                           | The package name, then the roots by PURL with their status, 12 skeleton rows first; a reachability verdict on a scan with a reachability record          |
| Open a node       | Press the box beside a component with dependencies                                   | Two skeleton rows, then up to 15 dependencies, one level in; at any depth                                                                                |
| More dependencies | Open a component with more than 15                                                   | "View More" after the last one; it adds the next 15                                                                                                      |
| Go to parent      | Under a parent with 9 or more shown, scroll until the parent's row is out of the box | "Go to Parent Component" after the last one; it scrolls the box back to the parent, not the page                                                         |
| More roots        | Open a scan with more than 25 roots                                                  | "View More" at the foot, three skeleton rows while it loads                                                                                              |
| Go to top         | Open enough nodes to scroll the box                                                  | "Go to Top" at the foot; edges fade while there is more that way                                                                                         |
| Collapse all      | Open some nodes, then press "Collapse All"                                           | Every node closes and the button is disabled; opening a node loads its first 15 again                                                                    |
| Switch views      | Open nodes, choose the list then the tree; then the AI-BOM tab then SBOM             | The same nodes are open, with nothing read again                                                                                                         |
| Scan pushed       | With nodes open while reachability runs, let it finish                               | Nothing moves; reopening a node, or leaving the tree and coming back, shows the verdicts on roots and dependencies                                       |
| Leave the page    | Open nodes, go to the apps list, open the same scan again                            | The tree is closed and read afresh                                                                                                                       |
| Dependency cycle  | Open a component that depends on itself, or two that depend on each other            | One level opens at each press; the page stays responsive                                                                                                 |
| Component         | Press a label at a root, then one two levels down                                    | The component's overview with parent 0, then with its immediate parent's id; pressing elsewhere on a row does nothing                                    |
| Keyboard          | Tab into the tree; use the arrows and Enter                                          | Up and down move, right opens then reaches the row's buttons, left closes then goes to the parent; a focus ring on rows and buttons                      |
| No components     | Open a scan with none                                                                | "No Components Found"                                                                                                                                    |
| Refused tree      | Make the component list or a dependencies request fail                               | "Failed to load SBOM components"; "Error: Could not load data" in place of the tree, or an open node with nothing under it that asks again when reopened |

## SBOM component details

One component at `/dashboard/sbom/apps/:id/scans/:file/components/:component/:parent/overview`, standalone and inside irene (see "SBOM component details embed"). It needs a completed scan with a dependency that has several parents, an AI component, an ML model and a component with more than 10 vulnerabilities. No `?mock=` scenarios exist.

| Scenario            | How to get there                                                                                                                                           | Expected                                                                                                                                                                  |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Open                | Press a component's label in the tree or the list                                                                                                          | The bom-ref up to its last colon and the name; breadcrumb SCA > All components & vulnerabilities (app) > Component details                                                |
| Bare address        | Open `.../components/:id/:parent` without a tab                                                                                                            | The overview, under the same parent; Back does not loop                                                                                                                   |
| Wrong parent        | Change the parent in the address to one the component does not have                                                                                        | "Parent component not found" once; the overview under parent 0; Back does not return to the bad address                                                                   |
| Many parents        | In the scan's tree press View More twice, expand a component and open a dependency that many components share, such as a common Kotlin or AndroidX library | Its details under the parent it was opened from, with that parent at the top of the tree and no "Parent component not found"; "Multiple parents" lists every other parent |
| Summary             | Open a library, an ML model and an AI component                                                                                                            | Reference link only for the model; family, purpose, locations and identification only for AI; reachability only with a summary                                            |
| Locations           | Open an AI component found in several places; hover the info icon                                                                                          | The first and "(+N more)"; all of them, one a line                                                                                                                        |
| Dependency tree     | Open a dependency with several parents                                                                                                                     | The tree from the first parent with the component highlighted; "Multiple parents" lists the others; lines unbroken, none running past a finished level                    |
| No tree             | Open an ML model, or any component of an outdated file                                                                                                     | No dependency tree; an ML model has no Vulnerabilities tab                                                                                                                |
| Vulnerabilities     | Open the tab of a component with more than 10                                                                                                              | Ten a page, the address unchanged; several rows open at once; turning a page closes them                                                                                  |
| Open a row          | Press the arrow                                                                                                                                            | Description, affected and fixed versions or the empty illustration, source, and "View insight" when the finding has a verdict                                             |
| Refused             | Make the vulnerabilities request fail                                                                                                                      | A notification and "Error: Could not load data", never that there are no known vulnerabilities                                                                            |
| Refused later page  | With several pages of vulnerabilities, make only the second one fail and press "Next"                                                                      | "Error: Could not load data" with the pages still there: "Previous" brings the first page back                                                                            |
| Fresh read          | Switch tabs; press the parent's label in the tree, then the highlighted one; change a component on the server in between                                   | Tabs do not read the component again; each other opening shows what the server holds now, the old page (a skeleton after a second) staying until it is read               |
| Outdated while open | Leave a component open while its scan becomes outdated                                                                                                     | The dependency tree goes                                                                                                                                                  |
| Scroll              | Scroll a long list and open a component; press Back                                                                                                        | The page opens at the top; Back may open the list at the top too, as in irene                                                                                             |

## SBOM component insights

One component's vulnerabilities at `/dashboard/sbom/apps/:id/scans/:file/components/:component/:parent/insights`, standalone and inside irene; what only irene's side changes is under "SBOM component insights embed". It needs an outdated component without vulnerabilities, one with more than 100, and one with both a CVE and a GHSA vulnerability and a reachability verdict. No `?mock=` scenarios exist.

| Scenario              | How to get there                                                                                                                           | Expected                                                                                                                                                                                                            |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Open                  | On a component's Vulnerabilities tab open a row and press "View insight"                                                                   | The page at that vulnerability, from the top, with no skeleton; breadcrumb SCA > All Components and Vulnerabilities (app) > Component Details > Reachability Insights; the tab reads "Reachability Insights \| SCA" |
| Shared link           | Open `.../insights?vuln=<id>` in a new tab, then with the id in small letters, with a CVE for a GHSA vulnerability, and with an unknown id | That vulnerability each time, the first for the unknown one; the address stays as typed; the breadcrumb has no Component Details step                                                                               |
| Scan step             | Press "All Components and Vulnerabilities" in the breadcrumb of a shared link                                                              | The scan on its Complete view                                                                                                                                                                                       |
| Header                | Open a Maven component, then one with a long name in a narrow window                                                                       | `maven::group : artifact` without the version, and its status on the right; the name breaks and the status goes below                                                                                               |
| Component details box | Open the page, then press the arrow                                                                                                        | Closed at first, with the dependency type, version, latest version and licences as chips; then the summary without its reachability row, and no chips                                                               |
| Reachability overview | Open a component with a verdict, then one without                                                                                          | The four counts; no card                                                                                                                                                                                            |
| Pager                 | Press next and previous, by mouse and by keyboard                                                                                          | The vulnerability, its panel closed again, and `?vuln=` change; no request; the focus stays on the arrow; Back leaves the page                                                                                      |
| Pager number          | Type 3 and press Enter; type 999, 0, 1.5 and nothing, leaving the box each time                                                            | The third; the last; the first; the last two change nothing and the real position returns                                                                                                                           |
| One CVE listed twice  | Open a component with a GHSA vulnerability whose source names a CVE that is listed on its own later                                        | Next goes from the one to the other and on; `?vuln=<the CVE>` opens its own entry                                                                                                                                   |
| Many vulnerabilities  | Open a component with more than 100                                                                                                        | Two requests, `limit=100` and one for the rest; "of" shows the full count, 500 at most                                                                                                                              |
| Advisory              | Hover and press the id of a CVE and of a GHSA; open one with no usable source                                                              | "Open the advisory" or "Open the GitHub Security Advisory", in a new tab; plain text                                                                                                                                |
| Remediation           | Open Remediation on a reachable vulnerability with a fix, of a Maven, an npm, a CocoaPods and a Swift or Python component                  | A snippet for `app/build.gradle.kts`, `package.json` and `Podfile`; for the last one the version to change to, with no snippet and no mention of Gradle                                                             |
| No vulnerabilities    | Open the insights of a component with none, up to date and outdated                                                                        | "No known vulnerabilities."; for the outdated one also both versions                                                                                                                                                |
| Refused               | Make the vulnerabilities request fail, then let it succeed and press "Retry"                                                               | The error in the box, the rest of the page as usual; a skeleton, then the list                                                                                                                                      |
| Fresh read            | Open the insights, leave, change the component on the server, open them again                                                              | What the server holds now; nothing is read again when the window is focused                                                                                                                                         |
| Another component     | Open the insights of one component, then type the address of another's                                                                     | The second one's trail, starting from SCA > All Components and Vulnerabilities                                                                                                                                      |

## SBOM component inventory

The components of every app at `/dashboard/sbom/component-inventory`, standalone and inside irene; what only irene's side changes is under "SBOM component inventory embed". It needs an account with the SBOM feature and several scanned apps that share components, one of them scanned more than once. No `?mock=` scenarios exist.

| Scenario             | How to get there                                                                                            | Expected                                                                                                                                                                |
| -------------------- | ----------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Open                 | Press "Component Search" on the apps list                                                                   | The title, the search box and the search prompt; no request; breadcrumb SCA > All Components, whose first step leads to the apps list                                   |
| Short search         | Type one or two characters                                                                                  | A hint under the box, the prompt stays, and nothing is requested; `component_query` is still in the address                                                             |
| Search               | Type three characters or more and stop                                                                      | The loading state from the third character, then the components; `component_query` in the address and the first page                                                    |
| Search while loading | On a slow network type a search, wait a second, then type another                                           | Loading until the second search is answered; the first answer never shows                                                                                               |
| Clear                | Press "Clear"                                                                                               | The box and the address are emptied at once, and the prompt is back                                                                                                     |
| Type filter          | Choose "Library"                                                                                            | Only libraries, the first page, `component_type=library` in the address; the button reads "Library" with a coloured icon                                                |
| Clear filter         | Narrow a search until nothing is found, then press "Clear Filter"                                           | The button stays usable; every type again, and `component_type` leaves the address                                                                                      |
| Pages                | Use "Next" and the "Records per page" select                                                                | The offset and limit are in the address; changing the page size returns to the first page                                                                               |
| Shared link          | Open `/dashboard/sbom/component-inventory?component_query=okhttp&component_type=library&component_limit=25` | The box, the filter, the page size and the rows match the address                                                                                                       |
| From a notification  | Press the component link of an SBOM vulnerability or component notification                                 | The inventory searched for that component                                                                                                                               |
| Open a component     | Press a row; do it again with Tab and Enter                                                                 | A drawer with its name, type, versions (none for a component without), status and the apps that hold it; closing it returns the focus to the row                        |
| Scan history         | Press the words "Include scan history"                                                                      | Every past scan that held it, from the first page; opening another component starts without it, with the page size kept                                                 |
| Open an app          | Press an app in the drawer                                                                                  | The component's details inside that app's latest scan; breadcrumb SCA > All Components > Component Details, whose middle step returns to the last search, type and page |
| Open a past scan     | As above with the history on                                                                                | The component's details inside that scan                                                                                                                                |
| Common name          | Open an app of a component whose name many others share, such as "core"                                     | That component, however many the scan holds                                                                                                                             |
| Not in the app       | Open an app whose latest scan no longer holds the component                                                 | "Could not find this component in the selected app."; the drawer stays                                                                                                  |
| Change of mind       | On a slow network press an app, then close the drawer                                                       | Nothing opens and no toast                                                                                                                                              |
| Export               | Press "Download .xlsx"                                                                                      | The button spins until the file opens in a new tab                                                                                                                      |
| Export, then close   | Press "Download .xlsx", close the drawer and open another component                                         | The button is busy there too, and the file still opens                                                                                                                  |
| Export, then leave   | Press "Download .xlsx" and leave the page                                                                   | No file opens                                                                                                                                                           |
| Refused              | Make the search, the apps or the export request fail                                                        | A toast with the server's reason; in place of the components or the apps, "Error: Could not load data"                                                                  |
| Refused later page   | With several pages, make only the second one fail and press "Next", in the list and in the drawer           | The same, with the pages still there: "Previous" brings the first page back                                                                                             |
| Past the end         | Open `/dashboard/sbom/component-inventory?component_query=okhttp&component_offset=100000`                   | The table's header without rows, and the pages, not "No Components Found"                                                                                               |
| App without an icon  | Open a component held by an app whose row carries no icon                                                   | The icon of the app's last uploaded file                                                                                                                                |
| Narrow window        | Narrow the window until a vulnerable, outdated component's status no longer fits on a line                  | The two chips stand one above the other, inside the table                                                                                                               |

## SBOM component inventory embed

The inventory drawn inside irene's own `/dashboard/sbom/component-inventory` route, checked on `pnpm startprod` with an account that has the SBOM feature, several scanned apps and an SBOM component notification. No `?mock=` scenarios exist. The page's own behaviour is under "SBOM component inventory".

| Scenario               | How to get there                                                                                            | Expected                                                                                                                          |
| ---------------------- | ----------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Open                   | Hard-reload `/dashboard/sbom/component-inventory`                                                           | irene's skeleton, then the React page with no jump, no second loader and no second trail; the tab reads "Component Search \| SCA" |
| Shared link            | Hard-reload it with `?component_query=okhttp&component_type=library&component_limit=10&component_offset=10` | The box, the filter, the page size, the page and the rows match the address                                                       |
| Unknown type           | As above with `component_type=firmware`                                                                     | The address keeps it, and what the server answers is shown                                                                        |
| Search                 | Search, choose a type, press "Next"                                                                         | The address follows, with no history entry; one request for each change                                                           |
| An app, then Back      | Search, press a component, press an app, then Back                                                          | The drawer closes as the component opens; the same search, with no drawer, no overlay, and a page that scrolls                    |
| "All Components" step  | As above, but press "All Components"; repeat for `1.10`, `a b` and `a&b`                                    | The search, type and page left, the text exactly as typed                                                                         |
| Forward                | Press Back, search for something else, press Forward, then "All Components"                                 | The second search                                                                                                                 |
| Drawer and Back        | Open the page from the apps list with a search, open a drawer, press Back                                   | The apps list; no drawer or overlay, and the page scrolls                                                                         |
| Component Search       | Search, press "SCA" in the trail, then "Component Search"                                                   | The search left; after a reload, the search prompt                                                                                |
| Notification elsewhere | Search with a type, go to page 2, open the apps list, press a component notification's "View component"     | Its component in the box, the address and the list, on the first page, still of that type                                         |
| Notification here      | Press it with the inventory open; again after searching for something else; again on page 2                 | Its component in the box, the address and the list each time, on the first page; the notifications close                          |
| Back from one          | After the second press above, press Back, then Forward                                                      | The search typed in between, then the notification's                                                                              |
| Typed, then Back       | On a slow network, open it from a page of irene's, type a search and press Back at once                     | That page opens at its own address, and Forward returns to the inventory                                                          |
| Version-like name      | Press a notification of a component named `1.10`, if there is one                                           | `1.10` in the box, not `1.1`, and the list searched for it                                                                        |
| SCA in the sidebar     | Search, press "SCA" in the sidebar, then Back                                                               | The apps list; then the search                                                                                                    |
| Export                 | Press "Download .xlsx" and wait; then again, leaving the page at once                                       | The file opens in a new tab; then no file opens                                                                                   |
| Above irene's chrome   | Open the drawer, the type list and a refused search's toast, at a narrow width too                          | Each is above irene's top bar and side menu                                                                                       |

## SBOM component details embed

The component details drawn inside irene's own `/dashboard/sbom/apps/:id/scans/:file/components/:component/:parent` routes, checked on `pnpm startprod` with an account that has the SBOM feature. No `?mock=` scenarios exist. The page's own behaviour is under "SBOM component details".

| Scenario                       | How to get there                                                                                                                      | Expected                                                                                                                                                          |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Open                           | Hard-reload a component's address, on each tab                                                                                        | irene's skeleton, then the React page with no second loader and no second trail; the tab reads "Overview \| Component Details \| SCA" or "Vulnerabilities \| ..." |
| Tabs                           | Change tab a few times, then press Back and Forward                                                                                   | No skeleton and no request for the component; each change is a step Back returns through, and pressing the open tab adds none                                     |
| Tab, then the scan             | Change tab, then press the "All Components and Vulnerabilities" crumb                                                                 | The scan                                                                                                                                                          |
| Filtered scan and back         | Filter a scan's list, open a component, press the scan crumb                                                                          | The list with the same filters                                                                                                                                    |
| From past analyses             | Open past analyses, a scan, then a component                                                                                          | The trail reads SCA / Past SCA Analyses / All Components and Vulnerabilities / Component Details                                                                  |
| Another component              | Scroll down and press another component's label in the tree; press Back                                                               | irene's skeleton, then that component from the top of the page; then the first one                                                                                |
| Other parents                  | Open a dependency with several parents and press one under "Multiple parents"                                                         | That parent's overview                                                                                                                                            |
| Wrong parent                   | Open a component from a scan, change the parent in the address to one it does not have; press Back                                    | "Parent component not found" once and the overview under parent 0, with no second skeleton from irene; Back leaves the page                                       |
| Wrong parent, then a tab       | As above, but change tab before pressing Back                                                                                         | The overview, read again behind irene's skeleton                                                                                                                  |
| Parents refused, then answered | Open a dependency under its parent with the parents request failing; let it succeed, change tab and back, press the highlighted label | The component under that parent, from the top of the page                                                                                                         |
| Insight and back               | On the vulnerabilities tab open a row and press "View insight"; press Back                                                            | The React insights page at that vulnerability, on irene's own route; then the vulnerabilities tab                                                                 |
| Insight, then its crumb        | As above, but press the insights page's scan crumb                                                                                    | The scan on its Complete view                                                                                                                                     |
| Insight, Back, then its step   | As "Insight and back", then press the "Reachability Insights" step of the trail                                                       | The React insights page at the same vulnerability                                                                                                                 |
| SCA in the sidebar             | Change tab, press "SCA" in the sidebar, then Back                                                                                     | The apps list; then the component on the tab that was open                                                                                                        |
| Refused                        | Make the component request fail and reload                                                                                            | irene's error page, as before                                                                                                                                     |

## SBOM component insights embed

The insights drawn inside irene's own `/dashboard/sbom/apps/:id/scans/:file/components/:component/:parent/insights` route, checked on `pnpm startprod` with an account that has the SBOM feature and a component with several vulnerabilities. No `?mock=` scenarios exist. The page's own behaviour is under "SBOM component insights".

| Scenario           | How to get there                                                                                                 | Expected                                                                                                                                                                                                               |
| ------------------ | ---------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Open               | Hard-reload the insights' address, with and without `?vuln=`                                                     | irene's skeleton, then the React page with no second loader and no second trail; that vulnerability, or the first; the tab reads "Reachability Insights \| SCA"                                                        |
| Pager              | Press next twice, then Back once                                                                                 | `?vuln=` changes with no request, no scroll and no history entry; Back leaves the page                                                                                                                                 |
| Back and Forward   | From a component's Vulnerabilities tab press "View insight", then next, Back, Forward                            | The tab, with no `?vuln=` in its address; then the insights at the vulnerability paged to. Each step shows irene's skeleton once, never the other page, and requests the component once from irene and once from React |
| Its own step       | As above, but after Back press the "Reachability Insights" step                                                  | The insights at the vulnerability paged to                                                                                                                                                                             |
| Scan step          | Filter a scan's list, open its insights from a row, page, press the scan crumb; then the same from a shared link | The list with the same filters; the scan on its Complete view                                                                                                                                                          |
| Insights row again | Open a row of a scan's Insights tab, page, press the scan crumb, open the same row                               | The first vulnerability                                                                                                                                                                                                |
| Another parent     | Page the insights of a component under one parent, then type the address of its details under another parent     | No step, or one without `?vuln=`                                                                                                                                                                                       |
| SCA in the sidebar | Page, press "SCA" in the sidebar, then Back                                                                      | The apps list; then the insights at the vulnerability paged to                                                                                                                                                         |
| Partner page       | From the insights press "Partner" in the sidebar, then Back, then Forward                                        | The insights at the vulnerability paged to; then irene's partner page at its own address, never the apps list's, with Back still returning to the insights                                                             |
| Id of digits       | Open `?vuln=1234` for a vulnerability with that id, page away and back, reload                                   | That vulnerability each time                                                                                                                                                                                           |
| Unknown address    | From a component's details type `.../components/:component/:parent/unknown`, then Back and Forward               | irene's not-found page, the details, and the not-found page again, never the apps list                                                                                                                                 |
| Refused            | Make the component request fail and reload                                                                       | irene's error page, as before                                                                                                                                                                                          |

## SBOM upselling

What SCA is, for an account without the SBOM feature, drawn inside irene's own `/dashboard/sbom` route and checked on `pnpm startprod` unless a row says otherwise. No `?mock=` scenarios exist.

| Scenario                  | How to get there                                                                                | Expected                                                                                                                                                                                        |
| ------------------------- | ----------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Open                      | Hard-reload `/dashboard/sbom/apps`                                                              | irene's skeleton, then the React page with no jump: the picture on the purple band, the SBOM and AI-BOM groups of four, "I'm interested"; no trail; the tab reads "SCA"                         |
| Any SBOM address          | Open `/dashboard/sbom`, the component inventory, and a scan's address from another organization | The same page at each address, with no error toast                                                                                                                                              |
| Ask                       | Press "I'm interested"                                                                          | The button loads and takes no second press; then the thumbs-up and the message; one `POST` to `/api/v2/feature_request/sbom`, and one `FEATURE_REQUEST_EVENT` with `feature: 'sbom'` from irene |
| Asked before              | Reload after asking                                                                             | The message, with no button                                                                                                                                                                     |
| Asked in a file's reports | Clear the storage, ask for SCA in a file's report drawer, then open the page                    | The message                                                                                                                                                                                     |
| Asked here, then a file   | Clear the storage, ask on the page, then open a file's report drawer                            | The drawer shows it as asked for                                                                                                                                                                |
| Refused                   | Clear the storage, make the request fail, press the button                                      | The server's message, or "please try again"; the button is back, and a reload still shows it                                                                                                    |
| Rate-limited              | As above, answered with a 429                                                                   | The countdown alone, with no second toast                                                                                                                                                       |
| Storage denied            | Block the site's storage in this app's own dev server, where the session allows it, and ask     | The message for this visit; the button again on the next                                                                                                                                        |
| Upsells hidden            | Turn on `hide_upsell_features` and open an SBOM address                                         | The projects page                                                                                                                                                                               |
| With the feature          | Turn the feature on and reload                                                                  | The SBOM pages, and no upselling                                                                                                                                                                |
| This app's own routes     | On `pnpm dev`, open `/dashboard/sbom` with the feature, then without it                         | The apps list; then the upselling at `/dashboard/sbom`, with no SBOM request besides the one the button sends                                                                                   |
