import { readLocalCache, writeLocalCache } from "./local-cache";

type CachedAmount = { mutez: string; usd?: string };

type CachedSection = { balance?: CachedAmount; staked?: CachedAmount };

type CachedBalances = Record<string, CachedSection>;

const STORAGE_KEY = "amami:sidebar-balances:v1";

const readAll = (): CachedBalances => readLocalCache<CachedBalances>(STORAGE_KEY) ?? {};

/** Last rendered amounts for a network, used while the assets load. */
export const readCachedSection = (network: string): CachedSection => readAll()[network] ?? {};

export const writeCachedAmount = (
  network: string,
  section: keyof CachedSection,
  amount: CachedAmount
) => {
  const cache = readAll();
  cache[network] = { ...cache[network], [section]: amount };
  writeLocalCache(STORAGE_KEY, cache);
};
