import { akMT } from '@irene/translations/intl';
import { AkChip } from '@irene/ui/ak-chip';
import { AkDivider } from '@irene/ui/ak-divider';
import { AkDrawer, AkDrawerBody, AkDrawerContent, AkDrawerHeader } from '@irene/ui/ak-drawer';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { AkTypography } from '@irene/ui/ak-typography';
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
      <AkDrawerContent className="w-120" data-test-privacy-pii-drawer>
        <AkDrawerHeader
          title={akMT('privacyModule.piiDetails')}
          closeLabel={String(akMT('close'))}
        />

        <AkDrawerBody noGutter>
          <div className="flex flex-col gap-2 px-5 py-3">
            <AkTypography color="textSecondary">{akMT('privacyModule.piiCategory')}</AkTypography>

            <AkTypography fontWeight="medium" data-test-privacy-pii-drawer-category>
              {pii?.type}
            </AkTypography>
          </div>

          <AkDivider />

          <div className="flex flex-col gap-3 px-5 py-3">
            <div className="flex items-center gap-1">
              <AkTypography color="textSecondary">
                {akMT('privacyModule.piiDataFound')}
              </AkTypography>

              {hasMany && (
                <AkChip size="small" variant="semi-filled-outlined" label={String(entries.length)} />
              )}
            </div>

            <div className="flex flex-col">
              {entries.map((entry, index) => (
                <PiiEntry key={`${entry.value}-${index}`} entry={entry} hasRule={hasMany} />
              ))}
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
 * @param props.hasRule - Whether a rule is drawn under it, for a category holding several.
 */
function PiiEntry({ entry, hasRule }: Readonly<{ entry: ApiPiiMetaData; hasRule: boolean }>) {
  const source = entry.text_source
    ? { title: akMT('source'), value: entry.text_source, isSpread: true }
    : entry.url
      ? { title: akMT('privacyModule.piiApiUrl'), value: entry.url, isSpread: false }
      : null;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(source?.value ?? '');
      akNotify.info(akMT('copiedToClipboard'));
    } catch {
      akNotify.error(akMT('somethingWentWrong'));
    }
  };

  return (
    <div className="flex flex-col gap-2 py-2" data-test-privacy-pii-entry>
      <div className="flex items-center justify-between gap-2">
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
        <div className="flex flex-col gap-1 rounded-sm bg-background-subtle px-3 py-2">
          <AkTypography fontWeight="bold" className="text-sm">
            {source.title}
          </AkTypography>

          <div
            className={`flex w-full items-center gap-1 ${
              source.isSpread ? 'justify-between' : 'justify-start'
            }`}
          >
            <AkTypography className="break-all">{source.value}</AkTypography>

            <AkIconButton
              size="small"
              onClick={copy}
              aria-label={String(akMT('copyToClipboard'))}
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

      {hasRule && <AkDivider />}
    </div>
  );
}
