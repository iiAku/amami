import { readLocalCache, writeLocalCache } from "./local-cache";

type Cache = Record<string, Record<string, number>>;

const STORAGE_KEY = "amami:nft-preview-counts:v1";

/** Last rendered NFT preview count of an account, used while the NFTs load. */
export const readCachedNftPreviewCount = (network: string, pkh: string): number =>
  readLocalCache<Cache>(STORAGE_KEY)?.[network]?.[pkh] ?? 0;

export const writeCachedNftPreviewCount = (network: string, pkh: string, count: number) => {
  const cache = readLocalCache<Cache>(STORAGE_KEY) ?? {};
  cache[network] = { ...cache[network], [pkh]: count };
  writeLocalCache(STORAGE_KEY, cache);
};
