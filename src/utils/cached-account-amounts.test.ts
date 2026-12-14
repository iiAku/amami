import { readCachedAccountAmounts, writeCachedAccountAmounts } from "./cached-account-amounts";

beforeEach(() => localStorage.clear());

describe("cached account amounts", () => {
  it("returns an empty object when nothing is cached", () => {
    expect(readCachedAccountAmounts("mainnet", "tz1")).toEqual({});
  });

  it("stores amounts per network and account, merging fields", () => {
    writeCachedAccountAmounts("mainnet", "tz1", { balance: "1000000" });
    writeCachedAccountAmounts("mainnet", "tz1", { staked: "2000000" });
    writeCachedAccountAmounts("shadownet", "tz1", { balance: "3000000" });

    expect(readCachedAccountAmounts("mainnet", "tz1")).toEqual({
      balance: "1000000",
      staked: "2000000",
    });
    expect(readCachedAccountAmounts("shadownet", "tz1")).toEqual({ balance: "3000000" });
  });
});
