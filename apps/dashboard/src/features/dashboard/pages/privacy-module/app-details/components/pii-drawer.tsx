import { useMemo } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkChip } from '@irene/ui/ak-chip';
import { AkDivider } from '@irene/ui/ak-divider';
import { AkDrawer, AkDrawerBody, AkDrawerContent, AkDrawerHeader } from '@irene/ui/ak-drawer';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';
import { akNotify } from '@irene/ui/notify';
import type { ApiPii, ApiPiiMetaData } from '@irene/api/services/privacy';

interface PiiDrawerProps {
  pii: ApiPii | null;
  onClose: () => void;
}

/**
 * One category of personal data in full: every value found, and where.
 *
 * @param props.pii - The category being read; nothing closes the panel.
 * @param props.onClose - Closes the panel.
 */
export function PiiDrawer({ pii, onClose }: Readonly<PiiDrawerProps>) {
  const entries = pii?.pii_data ?? [];
  const hasMany = entries.length > 1;

  return (
    <AkDrawer open={pii !== null} onOpenChange={(open) => !open && onClose()}>
      <AkDrawerContent className="w-170.5" data-test-privacy-pii-drawer>
        <AkDrawerHeader title={akMT('privacyModule.piiDetails')} closeLabel={akMT('close')} />

        <AkDrawerBody noGutter>
          <div className="m-5.25 border border-divider">
            <div className="flex flex-col gap-2.5 px-5.25 py-3.5">
              <AkTypography color="textSecondary">{akMT('privacyModule.piiCategory')}</AkTypography>

              <AkTypography fontWeight="medium" data-test-privacy-pii-drawer-category>
                {pii?.type}
              </AkTypography>
            </div>

            <AkDivider />

            <div className="flex flex-col gap-3.5 px-5.25 py-3.5">
              <div className="flex items-center gap-1.75">
                <AkTypography color="textSecondary">
                  {akMT('privacyModule.piiDataFound')}
                </AkTypography>

                {hasMany && (
                  <AkChip
                    size="small"
                    variant="semi-filled-outlined"
                    label={String(entries.length)}
                  />
                )}
              </div>

              <div className={cn('flex flex-col', hasMany && 'border border-divider')}>
                {entries.map((entry, index) => (
                  <PiiEntry key={`${entry.value}-${index}`} entry={entry} isGrouped={hasMany} />
                ))}
              </div>
            </div>
          </div>
        </AkDrawerBody>
      </AkDrawerContent>
    </AkDrawer>
  );
}

/**
 * One value found, where it came from, and what read it.
 *
 * @param props.entry - The value and its origin.
 * @param props.isGrouped - Whether it is one of several, which boxes and rules the list.
 */
function PiiEntry({ entry, isGrouped }: Readonly<{ entry: ApiPiiMetaData; isGrouped: boolean }>) {
  const source = useMemo(() => {
    if (entry.text_source) {
      return { title: akMT('source'), value: entry.text_source, isSpread: true };
    }

    if (entry.url) {
      return { title: akMT('privacyModule.piiApiUrl'), value: entry.url, isSpread: false };
    }

    return null;
  }, [entry]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(source?.value ?? '');
      akNotify.info(akMT('copiedToClipboard'));
    } catch {
      akNotify.error(akMT('somethingWentWrong'));
    }
  };

  return (
    <div className="flex flex-col" data-test-privacy-pii-entry>
      <div className={cn('flex items-center justify-between gap-2', isGrouped && 'px-5.25 py-3.5')}>
        <AkTypography fontWeight="medium" noWrap data-test-privacy-pii-entry-value>
          {entry.value}
        </AkTypography>

        <AkChip
          size="small"
          color="primary"
          variant="semi-filled"
          label={entry.source === 'BINARY' ? akMT('appBinary') : akMT('api')}
          data-test-privacy-pii-entry-source
        />
      </div>

      {source && (
        <div
          className={cn(
            'flex flex-col gap-1.75 border border-divider bg-background-subtle px-5.25 py-3.5',
            isGrouped && 'mx-5.25 mb-3.5'
          )}
        >
          <AkTypography fontWeight="bold" className="text-sm">
            {source.title}
          </AkTypography>

          <div
            className={cn(
              'flex w-full items-center gap-1.75',
              source.isSpread ? 'justify-between' : 'justify-start'
            )}
          >
            <AkTypography className="break-all">{source.value}</AkTypography>

            <AkIconButton
              size="small"
              onClick={copy}
              aria-label={akMT('copyToClipboard')}
              data-test-privacy-pii-entry-copy
            >
              <AkIcon
                name="material-symbols:content-copy-outline"
                className="size-4 text-foreground-muted"
              />
            </AkIconButton>
          </div>
        </div>
      )}

      {isGrouped && <AkDivider />}
    </div>
  );
}
