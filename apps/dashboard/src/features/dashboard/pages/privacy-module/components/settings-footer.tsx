import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';

interface SettingsFooterProps {
  isSaving: boolean;
  isSaveDisabled: boolean;
  onSave: () => void;
  onCancel: () => void;
}

/**
 * The controls under a settings tab.
 *
 * Both stay where they are while the change is being sent, the save carrying a
 * spinner beside its label: the footer keeps its height, the controls still read
 * as what they are, and neither can be pressed on a save already in flight.
 *
 * @param props.isSaving - Whether the change is being sent.
 * @param props.isSaveDisabled - Whether there is anything to save.
 * @param props.onSave - Sends the change.
 * @param props.onCancel - Puts the tab back to what was saved, or closes the panel.
 */
export function SettingsFooter({
  isSaving,
  isSaveDisabled,
  onSave,
  onCancel,
}: Readonly<SettingsFooterProps>) {
  return (
    <div className="flex shrink-0 gap-2.5 bg-background px-5.25 py-3.5 shadow-4">
      <AkButton
        onClick={onSave}
        loading={isSaving}
        disabled={isSaveDisabled}
        data-test-privacy-settings-save
      >
        {akMT('save')}
      </AkButton>

      <AkButton
        variant="outlined"
        color="neutral"
        onClick={onCancel}
        disabled={isSaving}
        data-test-privacy-settings-cancel
      >
        {akMT('cancel')}
      </AkButton>
    </div>
  );
}
