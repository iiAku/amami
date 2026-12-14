import { readCachedNftPreviewCount, writeCachedNftPreviewCount } from "./cached-nft-preview-counts";

beforeEach(() => localStorage.clear());

describe("cached nft preview counts", () => {
  it("returns 0 when nothing is cached", () => {
    expect(readCachedNftPreviewCount("mainnet", "tz1")).toBe(0);
  });

  it("stores the count per network and account", () => {
    writeCachedNftPreviewCount("mainnet", "tz1", 3);
    writeCachedNftPreviewCount("shadownet", "tz1", 1);

    expect(readCachedNftPreviewCount("mainnet", "tz1")).toBe(3);
    expect(readCachedNftPreviewCount("shadownet", "tz1")).toBe(1);
    expect(readCachedNftPreviewCount("mainnet", "tz2")).toBe(0);
  });
});
