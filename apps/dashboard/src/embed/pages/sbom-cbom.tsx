import { z } from 'zod';

import {
  DEFAULT_PAGE_SIZE,
  PAGE_SIZES,
} from '@/features/sbom/pages/cbom/hooks/use-crypto-asset-filters';

import { SbomCbomPage } from '@/features/sbom/pages/cbom';
import { ASSET_TYPES, SOURCES, STRENGTHS } from '@/features/sbom/pages/cbom/labels';

/*
  The page and the filters, as the host reads them off its address. Anyone can write an address,
  so what it gets wrong is left out rather than asked of the server.
*/
const requestSchema = z
  .object({
    q: z.string().min(1).optional().catch(undefined),
    asset_type: z.enum(ASSET_TYPES).optional().catch(undefined),
    source: z.enum(SOURCES).optional().catch(undefined),
    strength: z.enum(STRENGTHS).optional().catch(undefined),
    limit: z.coerce
      .number()
      .refine((limit) => PAGE_SIZES.includes(limit))
      .catch(DEFAULT_PAGE_SIZE),
    offset: z.coerce.number().int().min(0).catch(0),
  })
  .transform((request) => ({
    ...request,
    offset: request.offset - (request.offset % request.limit),
  }));

type PageProps = Parameters<typeof SbomCbomPage>[0];

const isFunction = (value: unknown) => typeof value === 'function';

/* What the host has to hand in, checked because it is not part of this app's build. */
const propsSchema = z.object({
  sbFileId: z.union([z.string().min(1), z.number()]),
  request: requestSchema,
  onRequestChange: z.custom<PageProps['onRequestChange']>(isFunction),
  assetAddress: z.custom<PageProps['assetAddress']>(isFunction),
});

/**
 * The CBOM tab of the host's SBOM scan page.
 *
 * It has no address of its own: the host owns the page around it, which tab is open and what of
 * the list is in the address. Another file starts it afresh, so no filter is carried over from
 * the last one.
 *
 * @param props.sbFileId - The SBOM file to show.
 * @param props.request - The page and the filters the address has.
 * @param props.onRequestChange - Called when either changes, for the address.
 * @param props.assetAddress - Gives the address of an asset's page.
 */
export function SbomCbom(props: Readonly<Record<string, unknown>>) {
  const { sbFileId, request, onRequestChange, assetAddress } = propsSchema.parse(props);

  return (
    <SbomCbomPage
      key={sbFileId}
      sbFileId={sbFileId}
      openedOn={request}
      onRequestChange={onRequestChange}
      assetAddress={assetAddress}
    />
  );
}
