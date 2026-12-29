import { AkIcon } from '@irene/ui/ak-icon';
import { AkLink } from '@irene/ui/ak-link';
import type { ApiCryptoReference } from '@irene/api/services/sbom';

/**
 * A public document, opened in a tab of its own.
 *
 * @param props.reference - The document.
 */
export function ReferenceLink({ reference }: Readonly<{ reference: ApiCryptoReference }>) {
  return (
    <AkLink
      href={reference.url}
      target="_blank"
      color="primary"
      underline="always"
      className="wrap-anywhere"
    >
      {reference.title}

      <AkIcon
        name="material-symbols:arrow-outward"
        className="ml-0.5 inline size-3.5 align-text-bottom"
      />
    </AkLink>
  );
}
