import { SelectLanguage } from './components/select-language';

/**
 * The general tab of account settings. It holds the language setting alone.
 */
export function GeneralSettingsPage() {
  return (
    <div className="flex w-full flex-col p-5.25" data-test-general-settings>
      <SelectLanguage />
    </div>
  );
}
