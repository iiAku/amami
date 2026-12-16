import {
  formatPkh,
  formatTezAmountMin0Decimals,
  formatUsdAmount,
  prettyTezAmount,
  prettyTezAmountTruncated,
  truncate,
  truncateMiddle,
} from "./format";

describe("truncate", () => {
  it("should leave the text untouched if it's shorter than the limit", () => {
    expect(truncate("some text", 20)).toEqual("some text");
  });

  it("should shrink the text to fit into the limit", () => {
    expect(truncate("some text", 5)).toEqual("so...");
  });
});

describe("truncateMiddle", () => {
  it("should leave the text untouched if it's shorter than the limit", () => {
    expect(truncateMiddle("some text", 20)).toEqual("some text");
  });

  it("should keep the start and end of the text", () => {
    expect(truncateMiddle("LongAccountName", 13)).toEqual("LongAc…ntName");
    expect(truncateMiddle("AnotherLongName", 13)).toEqual("Anothe…ngName");
  });

  it("uses a single ellipsis character even at short lengths", () => {
    expect(truncateMiddle("some text", 3)).toEqual("s…t");
  });
});

test("formatPkh uses a single ellipsis between the address ends", () => {
  expect(formatPkh("tz123456789012345")).toBe("tz123…12345");
  expect(formatPkh("tz123456789012345", 6)).toBe("tz1234…012345");
});

test("prettyTezAmount trims trailing zeros and keeps up to 6 decimals", () => {
  expect(prettyTezAmount("1000000")).toBe("1 ꜩ");
  expect(prettyTezAmount("1500000")).toBe("1.5 ꜩ");
  expect(prettyTezAmount("0")).toBe("0 ꜩ");
  expect(prettyTezAmount("123")).toBe("0.000123 ꜩ");
  expect(prettyTezAmount("10000123")).toBe("10.000123 ꜩ");
  expect(prettyTezAmount("1000000123")).toBe("1,000.000123 ꜩ");
});

test("prettyTezAmountTruncated trims trailing zeros and displays up to 2 decimals", () => {
  expect(prettyTezAmountTruncated("1000000")).toBe("1 ꜩ");
  expect(prettyTezAmountTruncated("1234567")).toBe("1.23 ꜩ");
  expect(prettyTezAmountTruncated("1999999")).toBe("1.99 ꜩ");
  expect(prettyTezAmountTruncated("123")).toBe("0 ꜩ");
  expect(prettyTezAmountTruncated("1103800800")).toBe("1,103.8 ꜩ");
  expect(prettyTezAmountTruncated("1100000000")).toBe("1,100 ꜩ");
});

test("formatTezAmountMin0Decimals displays 0 decimals", () => {
  expect(formatTezAmountMin0Decimals("1000000")).toBe("1 ꜩ");
  expect(formatTezAmountMin0Decimals("123")).toBe("0.000123 ꜩ");
  expect(formatTezAmountMin0Decimals("10001230")).toBe("10.00123 ꜩ");
  expect(formatTezAmountMin0Decimals("1000012300")).toBe("1,000.0123 ꜩ");
});

test("formatUsdAmount displays USD currency without trailing zeros", () => {
  expect(formatUsdAmount("1000000")).toBe("$1,000,000");
  expect(formatUsdAmount("12.3")).toBe("$12.3");
  expect(formatUsdAmount("100012.30")).toBe("$100,012.3");
  expect(formatUsdAmount("1000012.300")).toBe("$1,000,012.3");
  expect(formatUsdAmount("1")).toBe("$1");
});
