import { z } from 'zod';
import { SbomCbomPage } from '@/features/sbom/pages/cbom';

/* What the host has to hand in, checked because it is not part of this app's build. */
const propsSchema = z.object({ sbFileId: z.union([z.string().min(1), z.number()]) });

/**
 * The CBOM tab of the host's SBOM scan page.
 *
 * It has no address of its own: the host owns the page around it and which tab is open. Another
 * file starts it afresh, so no filter or open asset is carried over from the last one.
 *
 * @param props.sbFileId - The SBOM file to show.
 */
export function SbomCbom(props: Readonly<Record<string, unknown>>) {
  const { sbFileId } = propsSchema.parse(props);

  return <SbomCbomPage key={sbFileId} sbFileId={sbFileId} />;
}
