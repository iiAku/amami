type CachedAmount = { mutez: string; usd?: string };

type CachedSection = { balance?: CachedAmount; staked?: CachedAmount };

type CachedBalances = Record<string, CachedSection>;

const STORAGE_KEY = "amami:sidebar-balances:v1";

const readAll = (): CachedBalances => {
  if (typeof localStorage === "undefined") {
    return {};
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY);

    return raw ? (JSON.parse(raw) as CachedBalances) : {};
  } catch {
    return {};
  }
};

/** Last rendered amounts for a network, used while the assets load. */
export const readCachedSection = (network: string): CachedSection => readAll()[network] ?? {};

export const writeCachedAmount = (
  network: string,
  section: keyof CachedSection,
  amount: CachedAmount
) => {
  if (typeof localStorage === "undefined") {
    return;
  }

  try {
    const cache = readAll();
    cache[network] = { ...cache[network], [section]: amount };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
  } catch {
    // A storage failure must never break the sidebar.
  }
};
