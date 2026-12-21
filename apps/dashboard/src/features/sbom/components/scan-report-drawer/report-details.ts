import type { ComponentType, SVGProps } from 'react';
import type { SbomReport, SbomReportStatus, SbomReportType } from '@irene/api/services/sbom';

/** One row of the drawer: what the report is, and the state it is in. */
export interface SbomReportDetails {
  /** Which file the server builds and serves for the row. */
  type: SbomReportType;
  primaryText: string;
  secondaryText: string;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
  copyText?: string;
  status?: SbomReportStatus;
  /** The record the row acts on; a row can be listed before the server has made one. */
  report?: SbomReport;
}
