import { ENUMS } from '@irene/enums';
import { AkPlatformIcon } from '@irene/ui/ak-platform-icon';

/**
 * The platform of an app, as its mark in a 40px square.
 *
 * Ported from irene: an iOS app draws the Apple mark and every other platform,
 * Windows and unknown ones included, draws the Android mark. irene falls back
 * to the app's own platform when the SBOM project has none; the caller
 * resolves that and passes `platform`.
 *
 * @param props.platform - The platform, as the API numbers it.
 * @param props.bordered - Draws a border around the square.
 */
export function SbomAppPlatform({
  platform,
  bordered = false,
}: Readonly<{ platform: number | null | undefined; bordered?: boolean }>) {
  const mark = platform === ENUMS.PLATFORM.IOS ? ENUMS.PLATFORM.IOS : ENUMS.PLATFORM.ANDROID;

  return (
    <div
      className="
        box-border flex size-10 items-center justify-center rounded-xs border border-transparent
        p-0.88
        data-[bordered=true]:border-border
      "
      data-bordered={bordered}
      data-test-sbom-app-platform
    >
      <AkPlatformIcon platform={mark} className="size-6" />
    </div>
  );
}
