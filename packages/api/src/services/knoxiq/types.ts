/**
 * A KnoxIQ scan of one file, as the server reports it once asked for.
 *
 * `status` is an `ENUMS.KNOXIQ_SCAN_STATUS` value. The listing reads it off
 * the file record rather than here, so this is what starting a scan returns.
 */
export interface ApiKnoxiqScan {
  id: number;
  file: number;
  status: number;
}
