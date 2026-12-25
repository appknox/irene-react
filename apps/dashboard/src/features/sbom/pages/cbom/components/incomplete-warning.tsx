import { useId } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkAlert, AkAlertDescription, AkAlertTitle } from '@irene/ui/ak-alert';
import { AkIcon } from '@irene/ui/ak-icon';

/**
 * Says that code of the app could not be read, so a short list is not taken for a clean app.
 *
 * A note and not an alert: it describes the page, and is there from the start.
 * The text is in the page's own colour, as amber on amber is too faint to read.
 */
export function IncompleteWarning() {
  const titleId = useId();

  return (
    <AkAlert variant="warning" role="note" aria-labelledby={titleId} data-test-cbom-incomplete>
      <AkIcon name="material-symbols:warning" />

      <AkAlertTitle id={titleId} className="text-foreground">
        {akMT('sbomModule.cbom.incomplete.title')}
      </AkAlertTitle>

      <AkAlertDescription className="text-foreground opacity-100">
        {akMT('sbomModule.cbom.incomplete.description')}
      </AkAlertDescription>
    </AkAlert>
  );
}
