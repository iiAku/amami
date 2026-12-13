import { getNavSection } from "./navigation";

describe("getNavSection", () => {
  it("returns the top-level section for nested paths", () => {
    expect(getNavSection("/home")).toBe("/home");
    expect(getNavSection("/home/owner/nft-id")).toBe("/home");
    expect(getNavSection("/nfts")).toBe("/nfts");
    expect(getNavSection("/operations")).toBe("/operations");
    expect(getNavSection("/rewards")).toBe("/rewards");
    expect(getNavSection("/address-book")).toBe("/address-book");
  });

  it("returns undefined for paths outside the side menu", () => {
    expect(getNavSection("/")).toBeUndefined();
    expect(getNavSection("/homefoo")).toBeUndefined();
    expect(getNavSection("/unknown/section")).toBeUndefined();
  });
});
