import { SbomUpsellingPage } from '@/features/sbom/pages/upselling';

/**
 * What Software Composition Analysis is, as a host draws it for an organization without the SBOM
 * feature. The page has no address of its own, so it needs no router.
 *
 * @param props.onRequested - The host's callback for a successful request. A host names its props
 *   at runtime, so anything that is not a function is passed over.
 */
export function SbomUpselling({ onRequested }: Readonly<Record<string, unknown>>) {
  const tellHost = () => {
    if (typeof onRequested === 'function') {
      onRequested();
    }
  };

  return <SbomUpsellingPage onRequested={tellHost} />;
}
