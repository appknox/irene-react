import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { AkMessageTranslate } from '@irene/translations/ak-message-translate';
import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkDivider } from '@irene/ui/ak-divider';
import { AkDrawer, AkDrawerBody, AkDrawerContent, AkDrawerHeader } from '@irene/ui/ak-drawer';
import { AkTabs, AkTabsList, AkTabsTrigger } from '@irene/ui/ak-tabs';
import { AkTypography } from '@irene/ui/ak-typography';

import { useOrganization } from '@/hooks/use-organization';
import { organizationAiFeaturesOptions } from '@/queries/organization';

import { PiiSettings } from './pii-settings';
import { ServerLocationSettings } from './server-location-settings';
import { SettingsTabsSkeleton } from './settings-skeletons';
import type { PrivacySettingsDraft } from '../utils/settings-helpers';

/** The tabs the panel can show, by the order they appear in. */
const PII_TAB = 'pii';
const SERVER_LOCATION_TAB = 'server-location';

interface SettingsDrawerProps {
  open: boolean;
  onClose: () => void;
}

/**
 * What the privacy scans look for, across the whole organization.
 *
 * Each tab holds its changes until they are saved, so leaving one with a change
 * pending is objected to rather than silently dropping it.
 *
 * @param props.open - Whether the panel is showing.
 * @param props.onClose - Closes the panel.
 */
export function SettingsDrawer({ open, onClose }: Readonly<SettingsDrawerProps>) {
  const isOrgPiiOn = useOrganization().aiFeatures().pii;
  const organizationId = useOrganization().selectedId();

  /*
    Asked for as the page renders rather than as the panel opens, so which tabs
    there are is settled before anyone opens it and the strip does not gain a
    tab under the reader.
  */
  const { data: aiFeatures, isPending: isAiFeaturesPending } = useQuery({
    ...organizationAiFeaturesOptions(organizationId),
    enabled: isOrgPiiOn,
  });

  /* A disabled query reads as pending, so the organization's own answer settles it. */
  const isPiiSettled = !isOrgPiiOn || !isAiFeaturesPending;
  const isPiiOn = isOrgPiiOn && aiFeatures?.pii === true;

  const [tab, setTab] = useState<string | null>(null);
  const [draft, setDraft] = useState<PrivacySettingsDraft>({});
  const [pendingTab, setPendingTab] = useState<string | null>(null);

  const activeTab = tab ?? (isPiiOn ? PII_TAB : SERVER_LOCATION_TAB);
  const isConfirming = pendingTab !== null;

  const close = () => {
    setTab(null);
    setDraft({});
    setPendingTab(null);
    onClose();
  };

  /* A tab left with a change pending is confirmed first; the change is dropped, not saved. */
  const chooseTab = (next: string) => {
    if (Object.keys(draft).length > 0) {
      setPendingTab(next);

      return;
    }

    setTab(next);
  };

  const confirmTabChange = () => {
    setTab(pendingTab);
    setDraft({});
    setPendingTab(null);
  };

  return (
    <AkDrawer open={open} onOpenChange={(isOpen) => !isOpen && close()}>
      <AkDrawerContent className="w-130" data-test-privacy-settings-drawer>
        <AkDrawerHeader
          title={isConfirming ? akMT('confirmation') : akMT('privacyModule.settings')}
          closeLabel={akMT('close')}
        />

        {isConfirming ? (
          <div
            className="mx-4 my-5 flex flex-col border border-border"
            data-test-privacy-settings-confirmation
          >
            <AkTypography className="p-5.25">
              <AkMessageTranslate
                id="privacyModule.unsavedChanges"
                values={{
                  tab:
                    activeTab === PII_TAB
                      ? akMT('privacyModule.pii')
                      : akMT('privacyModule.serverLocation'),
                }}
              />
            </AkTypography>

            <AkDivider color="dark" />

            <div className="flex gap-1.75 px-5.25 py-3.5">
              <AkButton
                onClick={() => setPendingTab(null)}
                data-test-privacy-settings-confirmation-cancel
              >
                {akMT('noGoBack')}
              </AkButton>

              <AkButton
                variant="outlined"
                color="neutral"
                onClick={confirmTabChange}
                data-test-privacy-settings-confirmation-continue
              >
                {akMT('yesContinue')}
              </AkButton>
            </div>
          </div>
        ) : (
          <AkDrawerBody
            noGutter
            className="
              mx-4 my-5 flex min-h-0 flex-auto flex-col overflow-hidden border border-border
            "
          >
            {isPiiSettled ? (
              <AkTabs value={activeTab} onValueChange={chooseTab} className="shrink-0 gap-0">
                <AkTabsList variant="line">
                  {isPiiOn && (
                    <AkTabsTrigger value={PII_TAB} data-test-privacy-settings-pii-tab>
                      {akMT('privacyModule.pii')}
                    </AkTabsTrigger>
                  )}

                  <AkTabsTrigger
                    value={SERVER_LOCATION_TAB}
                    data-test-privacy-settings-server-location-tab
                  >
                    {akMT('privacyModule.serverLocation')}
                  </AkTabsTrigger>
                </AkTabsList>
              </AkTabs>
            ) : (
              <SettingsTabsSkeleton />
            )}

            {isPiiSettled &&
              (activeTab === PII_TAB ? (
                <PiiSettings draft={draft} onDraftChange={setDraft} onClose={close} />
              ) : (
                <ServerLocationSettings draft={draft} onDraftChange={setDraft} onClose={close} />
              ))}
          </AkDrawerBody>
        )}
      </AkDrawerContent>
    </AkDrawer>
  );
}
