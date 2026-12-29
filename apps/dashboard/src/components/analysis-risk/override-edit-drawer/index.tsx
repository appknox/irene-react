import { Fragment, useState } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkDrawer, AkDrawerBody, AkDrawerContent, AkDrawerHeader } from '@irene/ui/ak-drawer';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import SeverityOverrideSuccess from '@irene/ui/svgs/severity-override-success.svg?react';

import { OverrideDetails } from './override-details';
import { OverrideForm } from './override-form';
import { SuccessPanel } from './success-panel';
import type { RiskOverrideModel, RiskOverrideOutcome, RiskOverrideView } from './types';

interface RiskOverrideDrawerProps {
  model: RiskOverrideModel;
  open: boolean;
  onClose: () => void;
}

/**
 * The panel where one finding's severity is overridden, read back, or cleared.
 *
 * It stays mounted and is drawn by `open`, so closing it plays the panel's own
 * slide out rather than taking the panel off the page mid-animation. What it
 * holds lives in `RiskOverrideViews`, below the content: the content is
 * unmounted once that animation finishes, which drops the view it was left on
 * so the next opening starts from whatever the server now holds.
 *
 * @param props.model - What the drawer draws and calls.
 * @param props.open - Whether the panel is open.
 * @param props.onClose - Closes the panel.
 */
export function RiskOverrideDrawer({ model, open, onClose }: Readonly<RiskOverrideDrawerProps>) {
  return (
    <AkDrawer open={open} onOpenChange={(next) => !next && onClose()}>
      <AkDrawerContent aria-describedby={undefined} data-test-override-drawer>
        <RiskOverrideViews model={model} onClose={onClose} />
      </AkDrawerContent>
    </AkDrawer>
  );
}

interface RiskOverrideViewsProps {
  model: RiskOverrideModel;
  onClose: () => void;
}

/**
 * Whichever of the panel's views is open, and the bar naming it.
 *
 * It opens on the details when a severity is already set by hand and on the
 * form when it is not, which is also what decides whether the form offers a way
 * back.
 *
 * @param props.model - What the drawer draws and calls.
 * @param props.onClose - Closes the panel.
 */
function RiskOverrideViews({ model, onClose }: Readonly<RiskOverrideViewsProps>) {
  const [openedOverridden] = useState(model.isOverridden);
  const [view, setView] = useState<RiskOverrideView>(model.isOverridden ? 'details' : 'form');
  const [outcome, setOutcome] = useState<RiskOverrideOutcome>('none');
  const [isResetting, setIsResetting] = useState(false);

  // Removes the severity override, then switches the drawer to its cleared view.
  const clearOverride = async (allUploads?: boolean) => {
    setIsResetting(true);

    try {
      await model.clearOverride(allUploads);
      setOutcome('reset');
    } catch {
      // The model reports the failure, so the drawer stays on the confirmation.
    } finally {
      setIsResetting(false);
    }
  };

  // Returns the drawer to the details panel, or `undefined` where there is no panel to return to.
  const goBack =
    outcome === 'none' && (view === 'reset' || (view === 'form' && openedOverridden))
      ? () => setView('details')
      : undefined;

  // Builds the header title for the open panel.
  const getDrawerTitle = () => {
    if (outcome !== 'none') {
      return akMT('successMessage');
    }

    if (view === 'reset') {
      return akMT('confirmation');
    }

    return view === 'form' ? akMT('editAnalysis') : akMT('overrideDetails');
  };

  return (
    <Fragment>
      <AkDrawerHeader
        title={getDrawerTitle()}
        closeLabel={akMT('close')}
        leading={
          goBack && (
            <AkIconButton
              size="small"
              className="text-inherit"
              onClick={goBack}
              aria-label={akMT('back')}
              data-test-override-drawer-back-button
            >
              <AkIcon name="material-symbols:arrow-back" />
            </AkIconButton>
          )
        }
      />

      <AkDrawerBody noGutter className="p-5.25">
        <div className="w-162.5 max-w-full rounded-xs border border-border">
          {outcome === 'saved' && (
            <SuccessPanel
              message={model.overrideSuccessMessage}
              illustration={<SeverityOverrideSuccess aria-hidden="true" />}
              testId="saved"
            />
          )}

          {outcome === 'none' && view === 'details' && (
            <OverrideDetails model={model} onView={setView} />
          )}

          {outcome === 'none' && view === 'form' && (
            <OverrideForm
              model={model}
              onCancel={openedOverridden ? () => setView('details') : onClose}
              onSaved={() => (openedOverridden ? setView('details') : setOutcome('saved'))}
            />
          )}

          {(outcome === 'reset' || (outcome === 'none' && view === 'reset')) &&
            model.renderResetConfirm({
              onReset: (allUploads) => void clearOverride(allUploads),
              onCancel: () => setView('details'),
              isResetting,
              isReset: outcome === 'reset',
            })}
        </div>
      </AkDrawerBody>
    </Fragment>
  );
}
