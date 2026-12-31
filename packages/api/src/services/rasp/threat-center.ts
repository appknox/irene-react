/** The severities Threat Center knows, most severe first. */
export const RASP_THREAT_SEVERITIES = ['critical', 'high', 'medium', 'low'] as const;

/** How severe a detection is. */
export type RaspThreatSeverity = (typeof RASP_THREAT_SEVERITIES)[number];

/** How far back Threat Center looks, shortest first. */
export const RASP_THREAT_RANGES = ['24h', '7d', '30d'] as const;

/** How far back Threat Center looks, ending now. */
export type RaspThreatRange = (typeof RASP_THREAT_RANGES)[number];

/** What the phone's policy decided about an event. */
export type RaspThreatResponse = 'monitor' | 'soft_block' | 'hard_block';

/** What every Threat Center read can be narrowed by. */
export interface ApiRaspThreatScope {
  range?: RaspThreatRange;
  app_id?: string;
  platform?: string;
}

/** What the lists of events and of devices can also be narrowed by, and which page of them. */
export interface ApiRaspThreatListRequest extends ApiRaspThreatScope {
  severity?: string;
  detection?: string;
  search?: string;

  /** The device whose events are read, by its `id`; events only. */
  device?: string;

  /** The moment page one was read, so that events arriving since move no row; events only. */
  until?: string;

  limit?: number;
  offset?: number;
}

/** Threat Center's figures. One rasp-api cannot know is null, never 0. */
export interface ApiRaspThreatSummary {
  detections: number;
  blockedShare: number | null;
  devicesAffected: number;
  installsAffectedShare: number | null;
  newDevices: number;
  latestPolicyShare: number | null;

  /** The period before; null while no event is held from before the range. */
  previous: {
    detections: number;
    blockedShare: number | null;
    devicesAffected: number;
    newDevices: number;
  } | null;
}

/** One bar of the chart: an hour or a day, and its detections by severity. */
export type ApiRaspThreatBucket = { start: string } & Record<RaspThreatSeverity, number>;

export interface ApiRaspThreatChart {
  bucketHours: number;
  buckets: ApiRaspThreatBucket[];
  policies: { appId: string; version: number; publishedAt: string }[];
}

export interface ApiRaspTopDetection {
  detection: string;
  severity: RaspThreatSeverity;
  count: number;
}

export interface ApiRaspTopApp {
  appId: string;
  platform: string;
  appVersion: string | null;
  count: number;
}

/** A detection that rose in the last 24 hours, and what most of its devices share. */
export interface ApiRaspThreatPattern {
  id: string;
  detection: string;
  severity: RaspThreatSeverity;
  appId: string;
  platform: string;
  events: number;
  devices: number;
  blockedShare: number | null;
  startedAt: string;

  /** Events per three hours, oldest first. */
  trend: number[];

  appVersion: string | null;
  model: string | null;
  osVersion: string | null;
}

/** How the installs themselves are doing. What no phone reports is null. */
export interface ApiRaspThreatHealth {
  installsReporting: number;
  installsRegistered: number;
  startedCleanlyShare: number | null;
  failedStarts: number | null;
  policyFetchedShare: number | null;
  badSignatures: number | null;
  goneQuiet: number | null;
}

export interface ApiRaspThreatEvent {
  id: string;
  eventId: string;
  detection: string;
  severity: RaspThreatSeverity;
  response: RaspThreatResponse;
  appId: string;
  platform: string;
  appVersion: string | null;
  policyVersion: number | null;
  deviceId: string;
  installId: string;
  model: string | null;
  osVersion: string | null;
  region: string | null;
  evidence: Record<string, unknown>;
  supportCode: string | null;
  receivedAt: string;
  detectedAt: string | null;
}

/** One event, with the message exactly as the phone sent it. */
export interface ApiRaspThreatEventDetail extends ApiRaspThreatEvent {
  record: Record<string, unknown>;
}

/** One app on one phone, with at least one detection. */
export interface ApiRaspThreatDevice {
  id: string;
  installId: string;
  appId: string;
  platform: string;
  appVersion: string | null;
  model: string | null;
  osVersion: string | null;
  region: string | null;
  topDetection: string;
  severity: RaspThreatSeverity;
  events: number;
  risk: number;
  sessionRisk: number | null;
  firstSeenAt: string;
  lastSeenAt: string;
  blocked: boolean;
}

/** One page of a Threat Center list. Counting stops at a limit, which `countIsExact` tells. */
export interface ApiRaspThreatPage<T> {
  count: number;
  countIsExact: boolean;
  until?: string;
  results: T[];
}
