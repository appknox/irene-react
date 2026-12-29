/** The tabs of the page, as its address names them. */
export const CRYPTO_ASSET_TABS = ['overview', 'quantum'] as const;

export type CryptoAssetTab = (typeof CRYPTO_ASSET_TABS)[number];
