import { useRef, useState, type DragEvent } from 'react';

import {
  AkSelect,
  AkSelectContent,
  AkSelectItem,
  AkSelectTrigger,
  AkSelectValue,
} from '@irene/ui/ak-select';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkLabel } from '@irene/ui/ak-label';
import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';
import type { ApiRaspAppRow } from '@irene/api/services/rasp';

import { RaspPanel, RaspPanelBody } from '@/features/rasp/components/rasp-panel';
import { megabytesOf } from '@/features/rasp/pages/protect/utils';

/** Props for `RaspProtectBinaryStep`. */
interface RaspProtectBinaryStepProps {
  file: File | null;
  apps: ApiRaspAppRow[];
  appId: string;
  onFile: (file: File | null) => void;
  onAppId: (appId: string) => void;
}

/**
 * The first step: the binary to wrap, dropped or chosen, and the Android app it
 * is a build of. The hosted flow wraps Android only; iOS needs signing set up.
 *
 * @param props.file - The chosen binary, null until one is.
 * @param props.apps - The Android apps a build can be for.
 * @param props.appId - The app chosen.
 * @param props.onFile - Called with a dropped or chosen file, or null to choose again.
 * @param props.onAppId - Called with the app chosen.
 */
export function RaspProtectBinaryStep({
  file,
  apps,
  appId,
  onFile,
  onAppId,
}: Readonly<RaspProtectBinaryStepProps>) {
  const input = useRef<HTMLInputElement>(null);
  const [isDraggedOver, setIsDraggedOver] = useState(false);

  const drop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDraggedOver(false);
    onFile(event.dataTransfer.files[0] ?? null);
  };

  return (
    <RaspPanel title={akMT('rasp.apps.protect.step.binary.title')}>
      <RaspPanelBody>
        {file ? (
          <div
            className="grid grid-cols-[48px_1fr_auto] items-center gap-3.5"
            data-test-rasp-protect-file
          >
            <span
              aria-hidden
              className="
                flex size-12 items-center justify-center rounded-lg bg-divider text-lg font-semibold
              "
            >
              {file.name[0]?.toUpperCase()}
            </span>

            <div className="flex min-w-0 flex-col">
              <AkTypography variant="body1" fontWeight="medium" breakWord>
                {file.name}
              </AkTypography>

              <AkTypography variant="body2" color="textSecondary">
                {akMT('rasp.apps.protect.fileSize', { size: megabytesOf(file) })}
              </AkTypography>
            </div>

            <AkButton variant="outlined" color="neutral" size="sm" onClick={() => onFile(null)}>
              {akMT('rasp.apps.protect.changeFile')}
            </AkButton>
          </div>
        ) : (
          <div
            className={cn(
              'flex flex-col items-center gap-1 rounded-lg border-2 border-dashed p-7 text-center',
              isDraggedOver
                ? 'border-primary bg-primary/5'
                : 'border-border-strong bg-background-subtle'
            )}
            onDragOver={(event) => {
              event.preventDefault();
              setIsDraggedOver(true);
            }}
            onDragLeave={() => setIsDraggedOver(false)}
            onDrop={drop}
            data-test-rasp-protect-dropzone
          >
            <AkTypography tag="h3" variant="subtitle2">
              {akMT('rasp.apps.protect.dropTitle')}
            </AkTypography>

            <AkTypography variant="body2" color="textSecondary" className="mb-3">
              {akMT('rasp.apps.protect.dropHint')}
            </AkTypography>

            <AkButton variant="outlined" color="neutral" onClick={() => input.current?.click()}>
              {akMT('rasp.apps.protect.chooseFile')}
            </AkButton>

            <input
              ref={input}
              type="file"
              accept=".apk,.aab"
              className="hidden"
              aria-label={akMT('rasp.apps.protect.chooseFile')}
              onChange={(event) => onFile(event.target.files?.[0] ?? null)}
              data-test-rasp-protect-file-input
            />
          </div>
        )}

        <div className="flex flex-col gap-1">
          <AkLabel id="rasp-protect-app-label" size="small">
            {akMT('rasp.apps.protect.androidApp')}
          </AkLabel>

          <AkSelect value={appId} onValueChange={onAppId} disabled={apps.length === 0}>
            <AkSelectTrigger aria-labelledby="rasp-protect-app-label" className="h-9 w-full">
              <AkSelectValue />
            </AkSelectTrigger>

            <AkSelectContent position="popper">
              {apps.map((app) => (
                <AkSelectItem key={app.appId} value={app.appId}>
                  {`${app.appId} · ${app.platform}`}
                </AkSelectItem>
              ))}
            </AkSelectContent>
          </AkSelect>

          {apps.length === 0 && (
            <AkTypography variant="body2" color="textSecondary" data-test-rasp-protect-no-apps>
              {akMT('rasp.apps.protect.noAndroidApps')}
            </AkTypography>
          )}

          <AkTypography variant="body2" color="textSecondary">
            {akMT('rasp.apps.protect.iosNote')}
          </AkTypography>
        </div>
      </RaspPanelBody>
    </RaspPanel>
  );
}
