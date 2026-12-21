import { useState, type ReactNode } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';

/** Props for the `SbomSummaryHeader` component. */
interface SbomSummaryHeaderProps {
  summary: ReactNode;
  actions?: ReactNode;
  collapsible?: ReactNode;
}

/**
 * The card at the head of a page: a summary, optional actions, and content
 * that opens beneath it on an arrow.
 *
 * @param props.summary - What the header says.
 * @param props.actions - Controls beside the summary.
 * @param props.collapsible - Content held behind the arrow, collapsed to start; no arrow without it.
 */
export function SbomSummaryHeader({
  summary,
  actions,
  collapsible,
}: Readonly<SbomSummaryHeaderProps>) {
  const [isOpen, setIsOpen] = useState(false);
  const hasCollapsible = collapsible !== undefined && collapsible !== null;

  return (
    <div className="box-border rounded-xs border border-border bg-background">
      <div className="flex items-center justify-between gap-2.63 px-3.5 py-2.63">
        <div className="w-full">{summary}</div>

        <div className="flex items-center gap-2.63">
          {actions && <div>{actions}</div>}

          {hasCollapsible && (
            <AkIconButton
              aria-label={isOpen ? akMT('collapse') : akMT('expand')}
              aria-expanded={isOpen}
              onClick={() => setIsOpen((open) => !open)}
              data-test-sbom-summary-header-toggle
            >
              <AkIcon
                name={
                  isOpen ? 'material-symbols:arrow-drop-up' : 'material-symbols:arrow-drop-down'
                }
              />
            </AkIconButton>
          )}
        </div>
      </div>

      {hasCollapsible && isOpen && (
        <div
          className="border-t border-border px-3.5 py-2.63"
          data-test-sbom-summary-header-collapsible
        >
          {collapsible}
        </div>
      )}
    </div>
  );
}
