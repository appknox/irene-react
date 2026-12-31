import dayjs from 'dayjs';

import {
  RASP_THREAT_SEVERITIES,
  type ApiRaspThreatBucket,
  type RaspThreatResponse,
  type RaspThreatSeverity,
} from '@irene/api/services/rasp';

import { akMT } from '@irene/translations/intl';
import { cn } from '@irene/ui/cn';

import { formatRaspCount } from '@/features/rasp/utils/format';
import type { RaspStatus } from '@/features/rasp/components/rasp-status-chip';

/** Every detection a phone can report, as rasp-api names them. */
export const RASP_DETECTIONS = [
  'device.root',
  'device.root_hiding',
  'device.emulator',
  'device.jailbreak',
  'device.virtual_space',
  'device.virtual_camera',
  'device.voice_injection',
  'device.active_call',
  'device.dev_options',
  'device.insecure_config',
  'device.outdated_patch',
  'device.mock_location',
  'device.unknown_sources',
  'debug.debuggable_build',
  'debug.java_debugger',
  'debug.native_debugger',
  'instr.frida',
  'instr.xposed',
  'instr.inline_hook',
  'instr.substrate',
  'instr.objc_swizzle',
  'instr.dylib_injection',
  'instr.memory_dump',
  'instr.remote_access',
  'tamper.signature_mismatch',
  'tamper.code_integrity',
  'tamper.resource_integrity',
  'tamper.installer_untrusted',
  'tamper.rasp_self_integrity',
  'tamper.protection_stale',
  'tamper.malware',
  'tamper.dynamic_code_loading',
  'tamper.module_integrity',
  'tamper.patching_tool',
  'net.pinning_failure',
  'net.pinning_bypass_tool',
  'net.user_ca',
  'net.proxy',
  'net.vpn',
  'net.tls_enforcement',
  'net.insecure_wifi',
  'screen.capture',
  'screen.screenshot',
  'screen.overlay',
  'screen.external_display',
  'ui.clipboard',
  'ui.third_party_keyboard',
  'ui.accessibility_abuse',
  'attest.failed',
  'ai.automation',
  'ai.synthetic_input',
  'ai.deepfake',
  'ai.sensor_anomaly',
  'ai.face_swap_app',
  'ai.endpoint_not_allowed',
  'ai.request_replay',
  'ai.request_expired',
] as const;

type RaspDetection = (typeof RASP_DETECTIONS)[number];

/** A detection's ID as its text is keyed: `device.root` is `device_root`. */
type DetectionKey<T extends string> = T extends `${infer Group}.${infer Name}`
  ? `${Group}_${Name}`
  : T;

const isDetection = (id: string): id is RaspDetection =>
  RASP_DETECTIONS.some((detection) => detection === id);

const detectionKey = <T extends string>(id: T) => id.replace('.', '_') as DetectionKey<T>;

/**
 * What a detection is called. One this console does not know yet reads as its ID.
 *
 * @param id - The detection's ID.
 * @returns Its name.
 */
export const raspDetectionName = (id: string) =>
  isDetection(id) ? akMT(`rasp.threats.detection.${detectionKey(id)}`) : id;

/** Each severity's fill, which the chart and the ranked lists share. */
export const SEVERITY_FILL: Record<RaspThreatSeverity, string> = {
  critical: cn('bg-severity-critical'),
  high: cn('bg-severity-high'),
  medium: cn('bg-severity-medium'),
  low: cn('bg-severity-low'),
};

/** The chip each response is drawn as. */
export const RASP_RESPONSE_STATUS: Record<RaspThreatResponse, RaspStatus> = {
  monitor: 'monitoring',
  soft_block: 'warned',
  hard_block: 'blocked',
};

/**
 * A moment as the lists show it, in the viewer's time zone.
 *
 * @param iso - The moment.
 * @returns It, e.g. "19 Nov 21:44".
 */
export const formatThreatTime = (iso: string) => dayjs(iso).format('D MMM HH:mm');

/**
 * What the phone saw, as one line: "tool: frida · read from: maps".
 *
 * @param evidence - The labels the phone sent.
 * @returns The line, empty when it sent none.
 */
export const describeEvidence = (evidence: Record<string, unknown>) =>
  Object.entries(evidence)
    .map(([label, value]) => {
      const words = label.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();

      return `${words}: ${typeof value === 'object' ? JSON.stringify(value) : String(value)}`;
    })
    .join(' · ');

/**
 * A device's OS with its name. iPhones send "iOS 27.2" and Android phones the
 * number alone, which says little without the name.
 *
 * @param platform - The app's platform.
 * @param version - The version, as the phone sent it.
 * @returns It, e.g. "Android 17"; null when the phone sent none.
 */
export function osName(platform: string, version: string | null) {
  if (!version || !/^\d/.test(version)) {
    return version;
  }

  return `${platform === 'ios' ? akMT('iOS') : akMT('android')} ${version}`;
}

/**
 * What a bar of the chart covers. A day's bar is any 24 hours that end now or
 * a day or more ago, so it is named by the day it ends in, today being the last.
 *
 * @param start - When the bar starts.
 * @param bucketHours - How many hours it covers.
 * @returns The label below the axis, and the exact span.
 */
export function describeBucket(start: string, bucketHours: number) {
  const from = dayjs(start);

  if (bucketHours === 1) {
    return { label: from.format('HH:mm'), span: formatThreatTime(start) };
  }

  const to = from.add(bucketHours, 'hour');

  return {
    label: to.subtract(1, 'hour').format('D MMM'),
    span: `${formatThreatTime(start)} – ${formatThreatTime(to.toISOString())}`,
  };
}

/** A change since the period before, and whether it is for the better. */
export interface RaspThreatChange {
  label: string;
  tone: 'better' | 'worse' | 'same';
}

/**
 * States how a figure moved since the period before.
 *
 * @param now - The figure, null when it is not known.
 * @param before - The same figure of the period before, null when it is not known.
 * @param options.isShare - Whether it is a share, whose change is in points rather than percent.
 * @param options.isMoreBetter - Whether a rise is good news.
 * @returns The change, or undefined when there is nothing to compare with.
 */
export function threatChange(
  now: number | null,
  before: number | null | undefined,
  { isShare = false, isMoreBetter = false } = {}
): RaspThreatChange | undefined {
  if (now === null || before === null || before === undefined || (!isShare && before === 0)) {
    return undefined;
  }

  const moved = isShare ? now - before : ((now - before) / before) * 100;
  const value = Math.round(Math.abs(moved) * 10) / 10;

  if (value === 0) {
    return { label: akMT('rasp.threats.percent', { value: 0 }), tone: 'same' };
  }

  const values = { sign: moved > 0 ? '+' : '−', value: formatRaspCount(value) };

  return {
    label: isShare
      ? akMT('rasp.threats.summary.changePoints', values)
      : akMT('rasp.threats.summary.changePercent', values),
    tone: moved > 0 === isMoreBetter ? 'better' : 'worse',
  };
}

/**
 * How many detections a bar of the chart stands for.
 *
 * @param bucket - The bar's hour or day.
 * @returns The sum of its severities.
 */
export const bucketTotal = (bucket: ApiRaspThreatBucket) =>
  RASP_THREAT_SEVERITIES.reduce((sum, severity) => sum + bucket[severity], 0);

/**
 * The top of the chart's axis: the first of 1, 2, 4, 5 or 10 times a power of
 * ten that holds the tallest bar, and halves to a whole number.
 *
 * @param tallest - The tallest bar.
 * @returns The axis's highest mark, at least 2.
 */
export function axisTop(tallest: number) {
  if (tallest <= 2) {
    return 2;
  }

  const power = 10 ** Math.floor(Math.log10(tallest));

  return (
    [1, 2, 4, 5, 10].map((step) => step * power).find((top) => top >= tallest && top % 2 === 0) ??
    10 * power
  );
}
