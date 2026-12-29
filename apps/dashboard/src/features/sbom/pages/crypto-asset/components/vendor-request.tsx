import { useState } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkTypography } from '@irene/ui/ak-typography';

interface VendorRequestProps {
  title: string;
  text: string;
}

/** What came of the last press of the button. */
type CopyResult = 'copied' | 'failedToCopy';

/**
 * A text to send to whoever makes a library, with a button that copies it.
 *
 * @param props.title - Whom it is for.
 * @param props.text - The text.
 */
export function VendorRequest({ title, text }: Readonly<VendorRequestProps>) {
  const [result, setResult] = useState<CopyResult>();

  const copy = () =>
    /* Started in a promise, as a page that is not served over https has no clipboard to ask. */
    Promise.resolve()
      .then(() => navigator.clipboard.writeText(text))
      .then(
        () => setResult('copied'),
        () => setResult('failedToCopy')
      );

  return (
    <div className="flex flex-col gap-1.75" data-test-crypto-asset-request>
      <div className="flex flex-wrap items-center gap-2.25">
        <AkTypography variant="body2" color="textSecondary">
          {title}
        </AkTypography>

        <AkButton
          variant="outlined"
          color="neutral"
          size="sm"
          aria-label={akMT('sbomModule.cbom.details.copyRequest', { request: title })}
          onClick={() => void copy()}
        >
          {akMT('copy')}
        </AkButton>

        <AkTypography tag="span" variant="body2" color="textSecondary" role="status">
          {result && akMT(result)}
        </AkTypography>
      </div>

      <AkTypography
        tag="blockquote"
        breakWord
        className="
          border border-l-3 border-border border-l-foreground-muted px-2.75 py-2 whitespace-pre-line
        "
      >
        {text}
      </AkTypography>
    </div>
  );
}
