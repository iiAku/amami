import { readLocalCache, writeLocalCache } from "./local-cache";

type CachedAmounts = { balance?: string; staked?: string };

type Cache = Partial<Record<string, Partial<Record<string, CachedAmounts>>>>;

const STORAGE_KEY = "amami:account-amounts:v1";

/** Last rendered amounts of an account, used while the assets load. */
export const readCachedAccountAmounts = (network: string, pkh: string): CachedAmounts =>
  readLocalCache<Cache>(STORAGE_KEY)?.[network]?.[pkh] ?? {};

export const writeCachedAccountAmounts = (
  network: string,
  pkh: string,
  amounts: CachedAmounts
) => {
  const cache = readLocalCache<Cache>(STORAGE_KEY) ?? {};
  cache[network] = { ...cache[network], [pkh]: { ...cache[network]?.[pkh], ...amounts } };
  writeLocalCache(STORAGE_KEY, cache);
};
