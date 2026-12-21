import type { SbomProject } from '@irene/api/services/sbom';

/** Whether the app's latest scan found a vulnerability. */
export const isSbomProjectVulnerable = (project: Pick<SbomProject, 'status'>) =>
  project.status === 'VULNERABLE';
