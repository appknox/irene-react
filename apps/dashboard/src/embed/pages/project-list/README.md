# Project listing

Ported from irene at `cb715f376dad506d33aa176233249a95c13f6258` (25.14.2), the
commit `apps/irene` is vendored at. Read this tree's backlog with:

```
git -C ../irene log cb715f37..develop -- app/components/project-list app/components/project-overview app/components/app-file-card app/components/knox-iq
```

One commit past that baseline is already carried here: `65c464335`, which
debounces the search by 500 ms behind the same three-character gate and leaves
the clear control sending at once.

Rendered inside irene's `authenticated.dashboard.projects` route. The address
stays Ember's, so `/dashboard/projects` is **not** in `REACT_OWNED_PATHS`.

One page, no tabs, and no state in the address: what is filtered, sorted and
paged is React state, as it is in the Ember listing it replaces. Links out of
the screen — a file, a project's uploads, its settings, the comparison — are
anchors handed to the host through `openThroughHost`.

## The KnoxIQ card

An organization entitled to KnoxIQ gets a different card, not another row on
the one it replaces: `aiFeatures().knoxiq` picks `KnoxIqProjectCard` over
`ProjectCard` in `project-cards.tsx`. irene branches the same way, in
`app-file-card`, on `organization.isKnoxIqEnabled`.

Its irene source is `app/components/knox-iq/project-card/` and its four
subcomponents, plus `knox-iq/exploitability-level-icon` and
`knox-iq/status-chip`.

Everything the card draws hangs off two records:

- **`file`** — `knoxiq_status` picks the accent strip, whether the run control
  is offered, and whether the failed state shows; `is_knoxiq_automated` hides
  the control on a file KnoxIQ grades by itself. It is the listing's embedded
  `last_file`, tagged `file` by `ProjectService.getProjects`.
- **`file-exploitability`** — the counts by likelihood, from
  `v3/files/:id/exploitability`, tagged so the server's own updates land on it.

A file scanned before KnoxIQ (`knoxiq_status` of `LEGACY`) has no grading, so
the card keeps the findings ring of the card KnoxIQ replaces.

### What the server reports, and what it does not

`file-exploitability` is published over the websocket on every change, so the
counts follow a grading with no refetch. `knoxiq_status` is **not**: mycroft's
`file_post_save` publishes with `FileSerializer`, and only its subclass
`KnoxIQFileSerializer` carries the field. It is also a computed property rather
than a column, so no save on `File` would fire for it. No client can watch the
status change today, irene included.

### Differences from irene, and why

| Difference                                                            | Why                                                                                                                                                                |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| An accepted scan writes `knoxiq_status: PENDING` into the cached file | irene discards the response, so its run control stays up until the grading finishes. See the gap above.                                                            |
| The card navigates to the file on success, not on click               | irene wraps the card in a `LinkTo` and never calls `preventDefault`, so the anchor fires alongside the request. Waiting for the response keeps a refusal readable. |
| The accent strip's corners are the card's                             | A radius wider than the 5px strip is tall is scaled to fit, so irene's two curves cannot meet. The card rounds only its foot.                                      |
| No inactive-file marker on the file-id row                            | irene's KnoxIQ `file-details` draws only the label, the id and the platform icon.                                                                                  |
| The exploitability counts are not fetched for a legacy file           | irene fetches them in the card's constructor whatever the status, then draws the ring instead.                                                                     |
| The severity counts are the listing's own `severityCounts`            | irene's KnoxIQ `--severity-none` is `#a0a0a0`, the same as this tree's `--color-severity-untested`.                                                                |

## Tearing the embed down

The whole VAPT module is handed over at once, and the steps are in
[../README.md](../README.md). What is this screen's own:

- The route file that replaces this declaration renders `ProjectListPage` and
  carries `staticData.pageTitle`, which the host's `{{page-title 'Projects'}}`
  sets while the screen is embedded.
- `openThroughHost` and `requestHostNavigation` in `project-list/index.tsx`,
  `project-actions-menu.tsx`, `project-card.tsx` and `knoxiq-card/index.tsx`
  become the router's own `Link` and `navigate`.
- `project-list/index.tsx` returns its skeleton unconditionally once no host
  draws the wait, so `hostDrawsTheWait` and `useHoldScreenWhile` go with it.

### What comes out with the KnoxIQ card

Nothing here is shared with another screen yet, so when KnoxIQ is deprecated or
the card is replaced, all of it comes out together:

1. `features/projects/pages/project-list/components/knoxiq-card/` and the
   branch in `project-cards.tsx` that chooses it.
2. `features/projects/utils/format-knoxiq-count.ts`, whose only readers are
   that card's two sections.
3. `packages/api/src/services/knoxiq/`, and `getFileExploitability` with its
   endpoint and type in `services/file/`.
4. The KnoxIQ relations in `relations/project.ts` — `getKnoxIqScanProgress`,
   `offersKnoxIqScan`, the four scan-status predicates and the
   `exploitability` relation in `useProject`.
5. `--color-knoxiq-*` and `--color-exploitability-*` in
   `packages/ui/styles/theme.css`.
6. `file-exploitability` from `API_RECORD_TYPES`, once nothing else reads it.

`AkProgressBar` stays: it came from the store release-readiness screen and is
shared with it.
