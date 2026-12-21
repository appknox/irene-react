import { describe, expect, it } from 'vitest';

import { SBOM_REPORT_STATUS } from '@irene/api/services/sbom';
import { buildSbomReport } from '@tests/factories';

import {
  canGenerateReport,
  hasAiBomComponents,
  isReportGenerated,
  isReportGenerating,
  latestReport,
} from './report';

const { PENDING, STARTED, IN_PROGRESS, COMPLETED, FAILED } = SBOM_REPORT_STATUS;

describe('latestReport', () => {
  it('takes the first SBOM report and the first AI-BOM report separately', () => {
    const aiBom = buildSbomReport({ reportType: 'ai_bom' });
    const first = buildSbomReport({ reportType: 'sbom' });
    const second = buildSbomReport({ reportType: 'sbom' });

    expect(latestReport([aiBom, first, second], 'sbom')).toBe(first);
    expect(latestReport([first, aiBom, second], 'ai_bom')).toBe(aiBom);
    expect(latestReport([first], 'ai_bom')).toBeUndefined();
  });
});

describe('report status', () => {
  it('reads started and in progress as generating', () => {
    expect(isReportGenerating(STARTED)).toBe(true);
    expect(isReportGenerating(IN_PROGRESS)).toBe(true);
    expect(isReportGenerating(PENDING)).toBe(false);
    expect(isReportGenerating(undefined)).toBe(false);
  });

  it('reads only completed as generated', () => {
    expect(isReportGenerated(COMPLETED)).toBe(true);
    expect(isReportGenerated(FAILED)).toBe(false);
    expect(isReportGenerated(undefined)).toBe(false);
  });

  it('offers to generate a report that is pending, failed or missing', () => {
    expect(canGenerateReport(PENDING)).toBe(true);
    expect(canGenerateReport(FAILED)).toBe(true);
    expect(canGenerateReport(undefined)).toBe(true);
    expect(canGenerateReport(STARTED)).toBe(false);
    expect(canGenerateReport(IN_PROGRESS)).toBe(false);
    expect(canGenerateReport(COMPLETED)).toBe(false);
  });
});

describe('hasAiBomComponents', () => {
  it('keeps the AI-BOM row while the summary is unread and drops it for zero components', () => {
    expect(hasAiBomComponents(null)).toBe(true);
    expect(hasAiBomComponents(undefined)).toBe(true);
    expect(hasAiBomComponents({ total: 0 })).toBe(false);
    expect(hasAiBomComponents({ total: 3 })).toBe(true);
  });
});
