import type { ReactNode } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkChip } from '@irene/ui/ak-chip';
import { cn } from '@irene/ui/cn';

/**
 * What a status means, whatever the row calls it.
 *
 * - `ok`: protected, active, approved, succeeded, signed.
 * - `blocked`: blocked, failed, refused.
 * - `warned`: warned, needs attention, pending, unverified.
 * - `closed`: the app was closed on the device; also revoked.
 * - `monitoring`: detected and reported, with no reaction configured; also a job in progress.
 * - `off`: off, disabled, queued, not known.
 */
export type RaspStatus = 'ok' | 'blocked' | 'warned' | 'closed' | 'monitoring' | 'off';

/** The severities rasp-api reports, as the theme's severity tokens name them. */
export type RaspSeverity = 'critical' | 'high' | 'medium' | 'low' | 'info';

/** Each status's surface and dot: the colour is carried by both, the label stays dark. */
const STATUS_STYLES: Record<RaspStatus, { surface: string; dot: string }> = {
  ok: { surface: cn('bg-success-surface'), dot: cn('bg-success') },
  blocked: { surface: cn('bg-danger-surface'), dot: cn('bg-danger') },
  warned: { surface: cn('bg-warning-surface'), dot: cn('bg-warning') },
  closed: { surface: cn('bg-divider'), dot: cn('bg-neutral-800') },
  monitoring: { surface: cn('bg-info-surface'), dot: cn('bg-info') },
  off: { surface: cn('bg-divider'), dot: cn('bg-neutral-500') },
};

/** Each severity's dot; every severity sits on the same neutral surface. */
const SEVERITY_DOTS: Record<RaspSeverity, string> = {
  critical: cn('bg-severity-critical'),
  high: cn('bg-severity-high'),
  medium: cn('bg-severity-medium'),
  low: cn('bg-severity-low'),
  info: cn('bg-severity-untested'),
};

/** The chip both kinds draw: a tinted surface, a dot of the colour and a dark label. */
function RaspDotChip({
  surface,
  dot,
  label,
  ...data
}: Readonly<{ surface: string; dot: string; label: ReactNode }>) {
  return (
    <AkChip
      variant="semi-filled"
      size="small"
      label={label}
      labelColor="textPrimary"
      className={surface}
      icon={<span aria-hidden className={cn('size-2 rounded-full', dot)} />}
      {...data}
    />
  );
}

/**
 * A state on a row or a tile: a build's status, an app's path, a reaction.
 *
 * Six meanings, one colour each, per the design: Monitoring (detected, no
 * reaction) is its own blue so it never reads as Blocked, Warned or Closed. A
 * caller maps its own field onto one of them, as `raspBuildStatus` does for
 * builds, and passes the label the row should read.
 *
 * @param props.status - What the state means.
 * @param props.label - What the chip reads.
 */
export function RaspStatusChip({
  status,
  label,
}: Readonly<{ status: RaspStatus; label: ReactNode }>) {
  return (
    <RaspDotChip {...STATUS_STYLES[status]} label={label} data-test-rasp-status-chip={status} />
  );
}

/**
 * Whether a severity is one the theme colours.
 *
 * @param severity - The severity as the API spelled it.
 * @returns True for critical, high, medium, low and info.
 */
const isRaspSeverity = (severity: string): severity is RaspSeverity => severity in SEVERITY_DOTS;

/**
 * A severity, dotted in the theme's severity colour and named in the account's
 * language. A severity the theme does not colour reads as the API spelled it,
 * on the neutral dot.
 *
 * @param props.severity - The severity as the API reports it, in any case.
 */
export function RaspSeverityChip({ severity }: Readonly<{ severity: string }>) {
  const key = severity.toLowerCase();

  return isRaspSeverity(key) ? (
    <RaspDotChip
      surface={cn('bg-divider')}
      dot={SEVERITY_DOTS[key]}
      label={akMT(`rasp.common.severity.${key}`)}
      data-test-rasp-severity-chip={key}
    />
  ) : (
    <RaspDotChip {...STATUS_STYLES.off} label={severity} data-test-rasp-severity-chip={key} />
  );
}

/**
 * A neutral label beside a value: a platform, a carrier, a version, a count.
 *
 * @param props.label - What it reads.
 * @param props.mono - Sets it in the monospace face, for an id, a digest or a version.
 */
export function RaspTag({ label, mono = false }: Readonly<{ label: ReactNode; mono?: boolean }>) {
  return (
    <AkChip
      variant="semi-filled"
      size="small"
      label={label}
      labelClassName={mono ? 'font-mono' : undefined}
      data-test-rasp-tag
    />
  );
}
