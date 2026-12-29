import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';

/** The two ways a scheduled scan picks a device. */
export const DEVICE_SELECTIONS = [
  ENUMS.DS_AUTOMATED_DEVICE_SELECTION.ANY_DEVICE,
  ENUMS.DS_AUTOMATED_DEVICE_SELECTION.FILTER_CRITERIA,
];

/** What the server holds when a scan names no minimum OS version. */
export const ANY_VERSION = '';

// The select cannot carry an empty value, so the choice that means "any" is named.
export const ANY_VERSION_SELECT_VALUE = 'any';

/**
 * Names one way of picking a device.
 *
 * @param selection - The choice held.
 * @returns What it means, in the reader's own language.
 */
export const getDeviceSelectionLabel = (selection: number) =>
  selection === ENUMS.DS_AUTOMATED_DEVICE_SELECTION.FILTER_CRITERIA
    ? akMT('defineDeviceCriteria')
    : akMT('anyAvailableDeviceWithAnyOS');

/**
 * Names one device type.
 *
 * @param type - The type held.
 * @returns What it means, in the reader's own language.
 */
export const getDeviceTypeLabel = (type: number) => {
  if (type === ENUMS.DS_DEVICE_TYPE.PHONE_REQUIRED) {
    return akMT('phone');
  }

  return type === ENUMS.DS_DEVICE_TYPE.TABLET_REQUIRED ? akMT('tab') : akMT('any');
};
