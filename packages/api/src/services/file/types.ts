/**
 * An Appknox file, as the server sends it on the websocket.
 *
 * Only the fields a screen reads are listed; the server sends the whole file
 * record, and a field a screen starts reading is added here.
 */
export interface ApiFile {
  id: number;

  /** How far the static scan has got, 0 to 100. The findings are final at 100. */
  static_scan_progress: number;
}
