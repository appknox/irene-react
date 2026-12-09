import { Fragment, type ReactNode } from 'react';
import { AkSkeleton } from '@irene/ui/ak-skeleton';

/* The screen drawn as itself: nothing is filled, so only the stand-ins carry colour. */

/** A label above a value, as every field here is written. */
function Field({
  label,
  value,
  className = '',
}: Readonly<{ label: string; value: string; className?: string }>) {
  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <AkSkeleton className={`h-3.25 ${label}`} />

      <AkSkeleton className={`h-3.5 ${value}`} />
    </div>
  );
}

/** One section's card: its header, the rule under it, and the body. */
function Section({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <div className="w-full rounded-xs border border-border">
      <div className="flex items-center justify-between px-5.25 py-3.5">
        <AkSkeleton className="h-3.25 w-37.5" />

        <AkSkeleton variant="rectangular" className="size-8 rounded-xs" />
      </div>

      <div className="h-px w-full bg-border" />

      <div className="p-5.25">{children}</div>
    </div>
  );
}

/** The name, with the audit mark beside its label, and the description. */
function AccountOverview() {
  return (
    <Fragment>
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-1.75">
          <AkSkeleton className="h-3.25 w-56.25" />

          <AkSkeleton variant="circular" className="size-4 shrink-0" />
        </div>

        <AkSkeleton className="h-3.5 w-43.75" />
      </div>

      <Field label="w-25" value="w-75" className="mt-5.25" />
    </Fragment>
  );
}

/** The key, the masked secret with its note, and the expiry. */
function AccessToken() {
  return (
    <Fragment>
      <Field label="w-31.25" value="w-62.5" />

      <div className="mt-5.25 flex flex-col gap-1">
        <AkSkeleton className="h-3.25 w-37.5" />

        <div className="flex items-center gap-2.75">
          <AkSkeleton className="h-3.5 w-50" />

          <AkSkeleton className="h-3.5 w-11.25" />
        </div>

        <div className="mt-3.5 flex items-center gap-1">
          <AkSkeleton variant="circular" className="size-4 shrink-0" />

          <AkSkeleton className="h-3.25 w-87.5" />
        </div>
      </div>

      <Field label="w-25" value="w-37.5" className="mt-5.25" />
    </Fragment>
  );
}

/* The tree as it first opens: the public API with its six scopes, then the closed CLI. */
const SCOPE_ROWS = [
  { key: 'public-api', depth: 0, label: 'w-31.25', isGroup: true, hasInfo: false },
  { key: 'projects', depth: 1, label: 'w-50', isGroup: false, hasInfo: true },
  { key: 'scan-results', depth: 1, label: 'w-62.5', isGroup: false, hasInfo: true },
  { key: 'user', depth: 1, label: 'w-20', isGroup: true, hasInfo: false },
  { key: 'upload', depth: 1, label: 'w-37.5', isGroup: true, hasInfo: false },
  { key: 'team-operations', depth: 1, label: 'w-56.25', isGroup: false, hasInfo: true },
  { key: 'store-release', depth: 1, label: 'w-68.75', isGroup: false, hasInfo: true },
  { key: 'cli', depth: 0, label: 'w-25', isGroup: true, hasInfo: false },
];

/** The scopes. */
function SelectScope() {
  return (
    <div className="flex w-full flex-col">
      {SCOPE_ROWS.map((row) => (
        <div
          key={row.key}
          className={`
            flex w-full items-center gap-1.75 border border-border
            ${row.depth === 0 ? 'h-12 p-3.25 pl-3.5' : 'p-2.75 pl-8.75'}
          `}
        >
          <AkSkeleton variant="circular" className="size-5.25 shrink-0" />

          <AkSkeleton className={`h-3.5 ${row.label}`} />

          {row.hasInfo && <AkSkeleton variant="circular" className="size-4 shrink-0" />}

          {row.isGroup && (
            <AkSkeleton variant="rectangular" className="ml-auto size-6 rounded-xs" />
          )}
        </div>
      ))}
    </div>
  );
}

/** The project access, and the mark that explains it. */
function SelectedProject() {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-1.75">
        <AkSkeleton className="h-3.25 w-31.25" />

        <AkSkeleton variant="circular" className="size-4 shrink-0" />
      </div>

      <AkSkeleton className="h-3.5 w-50" />
    </div>
  );
}

/* The sections, in the order they are drawn. */
const SECTIONS = [
  { key: 'overview', body: <AccountOverview /> },
  { key: 'token', body: <AccessToken /> },
  { key: 'scope', body: <SelectScope /> },
  { key: 'projects', body: <SelectedProject /> },
];

/**
 * A service account's screen while it loads.
 *
 * It stands in row for row — the trail, the header card and the four sections —
 * so nothing moves once the screen arrives. The screen an account is made on
 * takes the same shape, since it holds the same four sections.
 */
export function ServiceAccountScreenSkeleton() {
  return (
    <div
      className="flex min-h-[calc(100vh-56px)] w-full flex-col"
      data-test-service-account-screen-skeleton
    >
      {/* The trail: four steps and the marks between them. */}
      <div className="flex items-center gap-1 pt-3.5 pb-5.25">
        <AkSkeleton className="h-3.25 w-20" />

        <AkSkeleton className="h-3.25 w-1" />

        <AkSkeleton className="h-3.25 w-15" />

        <AkSkeleton className="h-3.25 w-1" />

        <AkSkeleton className="h-3.25 w-25" />

        <AkSkeleton className="h-3.25 w-1" />

        <AkSkeleton className="h-3.25 w-17.5" />
      </div>

      {/* The header card. */}
      <div
        className="
          flex items-center justify-between gap-2.75 rounded-xs border border-border p-5.25
        "
      >
        <div className="flex flex-col gap-1">
          <AkSkeleton className="h-3.25 w-50" />

          <AkSkeleton className="h-3.25 w-100" />
        </div>

        <AkSkeleton variant="rectangular" className="size-9 rounded-xs" />
      </div>

      <div className="my-5.25 flex w-full flex-col gap-5.25">
        {SECTIONS.map((section) => (
          <Section key={section.key}>{section.body}</Section>
        ))}
      </div>
    </div>
  );
}
