import { readCachedSection, writeCachedAmount } from "./cached-sidebar-balances";

beforeEach(() => localStorage.clear());

describe("cached sidebar balances", () => {
  it("returns an empty section when nothing is cached", () => {
    expect(readCachedSection("mainnet")).toEqual({});
  });

  it("stores amounts per network and section", () => {
    writeCachedAmount("mainnet", "balance", { mutez: "1000000", usd: "0.5" });
    writeCachedAmount("mainnet", "staked", { mutez: "2000000" });
    writeCachedAmount("shadownet", "balance", { mutez: "3000000" });

    expect(readCachedSection("mainnet")).toEqual({
      balance: { mutez: "1000000", usd: "0.5" },
      staked: { mutez: "2000000" },
    });
    expect(readCachedSection("shadownet")).toEqual({ balance: { mutez: "3000000" } });
  });

  it("ignores corrupted storage", () => {
    localStorage.setItem("amami:sidebar-balances:v1", "not json");

    expect(readCachedSection("mainnet")).toEqual({});
  });
});
