import { fa1Token, fa2Token, hedgehoge, nft, tzBtsc, uUSD } from "@amami/test-utils";
import { GHOSTNET, MAINNET, mockImplicitAddress } from "@amami/tezos";
import { type RawTzktTokenMetadata } from "@amami/tzkt";

import {
  type FA12Token,
  type FA2Token,
  artifactUri,
  displayImageUri,
  formatTokenAmount,
  fromRawToken,
  fullId,
  getRealAmount,
  isPlaceholderNftUri,
  isTokenAmountWithinBalance,
  metadataUri,
  mimeType,
  royalties,
  thumbnailUri,
  tokenContractName,
  tokenDecimals,
  tokenNameSafe,
  tokenSymbolSafe,
  tokenUri,
} from "./Token";

import { mockFA2Token, mockMnemonicAccount, mockNFTBalance } from ".";

beforeEach(() => {
  vi.spyOn(console, "warn").mockImplementation(() => { });
});

describe("fromRaw", () => {
  test("fa1.2", () => {
    const result = fromRawToken(fa1Token.token);
    const expected = {
      type: "fa1.2",
      contract: "KT1UCPcXExqEYRnfoXWYvBkkn5uPjn8TBTEe",
      tokenId: "0",
    };
    expect(result).toEqual(expected);
  });

  describe("fa2", () => {
    test("valid fa2 token", () => {
      const result = fromRawToken(fa2Token.token);
      expect(result).toEqual({
        type: "fa2",
        contract: "KT1XZoJ3PAidWVWRiKWESmPj64eKN7CEHuWZ",
        tokenId: "1",
        metadata: {
          decimals: "5",
          name: "Klondike3",
          symbol: "KL3",
        },
      });
    });

    test("invalid fa2 token (missing tokenId)", () => {
      const { token } = fa2Token;
      delete (token as any).tokenId;
      const result = fromRawToken(token);
      expect(result).toEqual(null);
    });
  });

  describe("NFT", () => {
    it("returns FA2 token if decimals field is present", () => {
      const result = fromRawToken({ ...nft.token, metadata: { decimals: "5" } });
      expect(result).toEqual({
        type: "fa2",
        contract: "KT1GVhG7dQNjPAt4FNBNmc9P9zpiQex4Mxob",

        tokenId: "3",
        metadata: { decimals: "5" },
      });
    });

    it("parses valid NFT", () => {
      const expected = {
        type: "nft",
        contract: "KT1GVhG7dQNjPAt4FNBNmc9P9zpiQex4Mxob",
        tokenId: "3",
        displayUri: "ipfs://zdj7Wk92xWxpzGqT6sE4cx7umUyWaX2Ck8MrSEmPAR31sNWGz",
        id: 10899466223617,
        metadata: nft.token.metadata as RawTzktTokenMetadata,
        totalSupply: "1",
      };

      const { token } = nft;
      const metadata = token.metadata as RawTzktTokenMetadata;
      metadata.decimals = "0";
      expect(fromRawToken(token)).toEqual(expected);
      metadata.decimals = undefined;
      expect(fromRawToken(token)).toEqual(expected);
      delete metadata.decimals;
      expect(fromRawToken(token)).toEqual(expected);
    });
  });

  test("fa1 token with name symbol and decimals (tzBTC)", () => {
    const result = fromRawToken(tzBtsc(mockImplicitAddress(0)).token);

    const expected = {
      type: "fa1.2",
      contract: "KT1PWx2mnDueood7fEmfbBDKx1D9BAnnXitn",
      contractAlias: "tzBTC",
      tokenId: "0",
      metadata: {
        decimals: "8",
        name: "tzBTC",
        symbol: "tzBTC",
      },
    };
    expect(result).toEqual(expected);
  });

  test("fa1 token with name symbol decimals and icon (Hedgehoge)", () => {
    const result = fromRawToken(hedgehoge(mockImplicitAddress(0)).token);

    const expected = {
      type: "fa1.2",
      contract: "KT1G1cCRNBgQ48mVDjopHjEmTN5Sbtar8nn9",
      contractAlias: "Hedgehoge",
      tokenId: "0",
      metadata: {
        decimals: "6",
        name: "Hedgehoge",
        symbol: "HEH",
        icon: "ipfs://QmXL3FZ5kcwXC8mdwkS1iCHS2qVoyg69ugBhU2ap8z1zcs",
      },
    };
    expect(result).toEqual(expected);
  });

  test("fa2 token with thumbnailUri (uUSD)", () => {
    const result = fromRawToken(uUSD(mockImplicitAddress(0)).token);
    const expected = {
      type: "fa2",
      contract: "KT1QTcAXeefhJ3iXLurRt81WRKdv7YqyYFmo",
      tokenId: "0",
      metadata: {
        decimals: "12",
        name: "youves uUSD",
        symbol: "uUSD",
        shouldPreferSymbol: true,
        thumbnailUri: "ipfs://QmbvhanNCxydZEbGu1RdqkG3LcpNGv7XYsCHgzWBXnmxRd",
      },
    };

    expect(result).toEqual(expected);
  });
});

test("fullId", () => {
  expect(fullId(mockNFTBalance(0))).toEqual("KT1QuofAgnsWffHzLA7D78rxytJruGHDe7XG:mockId0");
});

describe("tokenContractName", () => {
  it("returns contract alias", () => {
    const nft = mockNFTBalance(0);
    nft.contractAlias = "some NFT";
    expect(tokenContractName(nft)).toEqual("some NFT");
  });

  it("returns contract address if alias is absent", () => {
    expect(tokenContractName(mockNFTBalance(0))).toEqual("KT1QuofAgnsWffHzLA7D78rxytJruGHDe7XG");
  });
});

describe("tokenNameSafe", () => {
  test("when metadata.name exists", () => {
    const fa1token: FA12Token = {
      type: "fa1.2",
      contract: "KT1QTcAXeefhJ3iXLurRt81WRKdv7YqyYFmo",
      tokenId: "0",
    };
    expect(tokenNameSafe(fa1token)).toEqual("FA1.2 token");
    const fa1tokenWithName = {
      ...fa1token,
      metadata: {
        name: "some token name",
      },
    };
    expect(tokenNameSafe(fa1tokenWithName)).toEqual("some token name");

    const fa2token: FA2Token = {
      type: "fa2",
      contract: "KT1QTcAXeefhJ3iXLurRt81WRKdv7YqyYFmo",
      tokenId: "123",
    };
    expect(tokenNameSafe(fa2token)).toEqual("FA2 token");
    const fa2tokenWithName = {
      ...fa2token,
      metadata: {
        name: "some token name",
      },
    };
    expect(tokenNameSafe(fa2tokenWithName)).toEqual("some token name");
  });

  test("get tokenName for NFT", () => {
    const nft = mockNFTBalance(0);

    expect(tokenNameSafe(nft)).toEqual("Tezzardz #0");

    nft.metadata = {};
    expect(tokenNameSafe(nft)).toEqual("NFT");
  });
});

describe("tokenSymbolSafe", () => {
  test("when metadata.symbol exists", () => {
    const fa1token: FA12Token = {
      type: "fa1.2",
      contract: "KT1QTcAXeefhJ3iXLurRt81WRKdv7YqyYFmo",
      tokenId: "0",
    };
    expect(tokenSymbolSafe(fa1token)).toEqual("FA1.2");
    const fa1tokenWithSymbol = {
      ...fa1token,
      metadata: {
        symbol: "some token symbol",
      },
    };
    expect(tokenSymbolSafe(fa1tokenWithSymbol)).toEqual("some token symbol");

    const fa2token: FA2Token = {
      type: "fa2",
      contract: "KT1QTcAXeefhJ3iXLurRt81WRKdv7YqyYFmo",
      tokenId: "123",
    };
    expect(tokenSymbolSafe(fa2token)).toEqual("FA2");
    const fa2tokenWithSymbol = {
      ...fa2token,
      metadata: {
        symbol: "some token symbol",
      },
    };
    expect(tokenSymbolSafe(fa2tokenWithSymbol)).toEqual("some token symbol");
  });

  test("get token symbol for NFT", () => {
    const nft = mockNFTBalance(0);
    expect(tokenSymbolSafe(nft)).toEqual("FKR0");

    nft.metadata = {};
    expect(tokenSymbolSafe(nft)).toEqual("NFT");
  });
});

describe("royalties", () => {
  it("returns an empty array when royalties are absent", () => {
    const nft = mockNFTBalance(0);

    delete nft.metadata.royalties;
    expect(royalties(nft)).toEqual([]);
  });

  it("returns an empty array when shares are absent", () => {
    const nft = mockNFTBalance(0);

    nft.metadata.royalties = {
      decimals: "1",
      shares: {},
    };
    expect(royalties(nft)).toEqual([]);
  });

  it("returns sorted shares as percentages", () => {
    const nft = mockNFTBalance(0);

    nft.metadata.royalties = {
      decimals: "4",
      shares: {
        [mockImplicitAddress(0).pkh]: "5",
        [mockImplicitAddress(2).pkh]: "4000",
        [mockImplicitAddress(1).pkh]: "200",
      },
    };
    expect(royalties(nft)).toEqual([
      { address: mockImplicitAddress(2).pkh, share: 40.0 },
      { address: mockImplicitAddress(1).pkh, share: 2.0 },
      { address: mockImplicitAddress(0).pkh, share: 0.05 },
    ]);
  });
});

describe("mimeType", () => {
  it("returns undefined if formats are absent", () => {
    const nft = mockNFTBalance(0);
    delete nft.metadata.formats;

    expect(mimeType(nft)).toBeUndefined();
  });

  it("returns the mime type of the artifact", () => {
    const nft = mockNFTBalance(0);
    nft.metadata.artifactUri = nft.displayUri + "salt";
    nft.metadata.formats = [
      {
        uri: nft.metadata.artifactUri,
        mimeType: "image/png",
      },
      {
        uri: nft.displayUri,
        mimeType: "image/jpg",
      },
    ];

    expect(mimeType(nft)).toEqual("image/png");

    delete nft.metadata.artifactUri;
    expect(mimeType(nft)).toEqual("image/jpg");
  });
});

describe("artifactUri", () => {
  it("returns artifactUri", () => {
    const nft = mockNFTBalance(0);
    nft.metadata.artifactUri = nft.displayUri + "salt";

    expect(artifactUri(nft)).toEqual(nft.metadata.artifactUri);
  });

  it("returns displayUri when artifactUri is absent", () => {
    const nft = mockNFTBalance(0);
    delete nft.metadata.artifactUri;

    expect(artifactUri(nft)).toEqual(nft.displayUri);
  });
});

describe("thumbnailUri", () => {
  it("returns thumbnailUri", () => {
    const nft = mockNFTBalance(0);
    nft.metadata.thumbnailUri = nft.displayUri + "salt";

    expect(thumbnailUri(nft)).toEqual(nft.metadata.thumbnailUri);
  });

  it("returns displayUri when thumbnailUri is absent", () => {
    const nft = mockNFTBalance(0);
    delete nft.metadata.thumbnailUri;

    expect(thumbnailUri(nft)).toEqual(nft.displayUri);
  });
});

describe("displayImageUri", () => {
  it("returns the metadata displayUri", () => {
    const nft = mockNFTBalance(0);
    nft.metadata.displayUri = nft.displayUri + "salt";

    expect(displayImageUri(nft)).toEqual(nft.metadata.displayUri);
  });

  it("returns the token displayUri when the metadata one is absent", () => {
    const nft = mockNFTBalance(0);
    delete nft.metadata.displayUri;

    expect(displayImageUri(nft)).toEqual(nft.displayUri);
  });
});

describe("isPlaceholderNftUri", () => {
  it("matches a placeholder CID wherever it appears", () => {
    expect(isPlaceholderNftUri("ipfs://QmNrhZHUaEqxhyLfqoq1mtHSipkWHeT31LNHb1QEbDHgnc")).toBe(true);
    expect(
      isPlaceholderNftUri("https://ipfs.fileship.xyz/QmNrhZHUaEqxhyLfqoq1mtHSipkWHeT31LNHb1QEbDHgnc")
    ).toBe(true);
  });

  it("doesn't match other or missing URIs", () => {
    expect(isPlaceholderNftUri("ipfs://QmRealArtworkCid")).toBe(false);
    expect(isPlaceholderNftUri(undefined)).toBe(false);
  });
});

describe("tokenUri", () => {
  it("builds the explorer link and encodes its path segments", () => {
    const nft = { ...mockNFTBalance(0), contract: "KT1 contract", tokenId: "1/2" };
    const network = { ...MAINNET, tzktExplorerUrl: "https://explorer.example.com/tzkt/" };

    expect(tokenUri(nft, network)).toBe(
      "https://explorer.example.com/tzkt/KT1%20contract/tokens/1%2F2"
    );
  });

  it("returns an empty string when the explorer URL is missing or unsafe", () => {
    const nft = mockNFTBalance(0);

    expect(tokenUri(nft, { ...MAINNET, tzktExplorerUrl: undefined })).toBe("");
    expect(tokenUri(nft, { ...MAINNET, tzktExplorerUrl: "javascript:alert(1)" })).toBe("");
    expect(tokenUri(nft, { ...MAINNET, tzktExplorerUrl: "not-a-url" })).toBe("");
  });
});

describe("metadataUri", () => {
  it("returns a tzkt link", () => {
    const nft = mockNFTBalance(0);

    expect(metadataUri(nft, MAINNET)).toEqual(
      "https://tzkt.io/KT1QuofAgnsWffHzLA7D78rxytJruGHDe7XG/tokens/mockId0/metadata"
    );
    expect(metadataUri(nft, GHOSTNET)).toEqual(
      "https://ghostnet.tzkt.io/KT1QuofAgnsWffHzLA7D78rxytJruGHDe7XG/tokens/mockId0/metadata"
    );
  });

  it("returns an empty string when the explorer URL is invalid", () => {
    expect(metadataUri(mockNFTBalance(0), { ...MAINNET, tzktExplorerUrl: undefined })).toBe("");
  });
});

describe("tokenDecimal", () => {
  it("returns token decimal if it's present in the metadata", () => {
    const fa2token: FA2Token = {
      type: "fa2",
      contract: "KT1QTcAXeefhJ3iXLurRt81WRKdv7YqyYFmo",
      tokenId: "123",
      metadata: {
        decimals: "3",
      },
    };
    expect(tokenDecimals(fa2token)).toEqual("3");
  });

  it("returns 0 if metadata doesn't have the decimal field", () => {
    const fa2token: FA2Token = {
      type: "fa2",
      contract: "KT1QTcAXeefhJ3iXLurRt81WRKdv7YqyYFmo",
      tokenId: "123",
      metadata: {},
    };
    expect(tokenDecimals(fa2token)).toEqual("0");
  });
});

describe("formatTokenAmount", () => {
  it("returns raw amount if no decimals are present", () => {
    expect(formatTokenAmount("1000")).toEqual("1,000");
  });

  it("returns raw amount if decimals field is 0", () => {
    expect(formatTokenAmount("1000", "0")).toEqual("1,000");
  });

  it("trims trailing zeros when decimals are present", () => {
    expect(formatTokenAmount("1000", "5")).toEqual("0.01");
  });

  it("does not show trailing zeros when amount is integer", () => {
    expect(formatTokenAmount("100000", "3")).toEqual("100");
  });

  it("preserves precision for tokens with many decimals", () => {
    expect(formatTokenAmount("1234567890123456789", "18")).toEqual("1.234567890123456789");
  });

  it("preserves precision for large integer amounts without decimals", () => {
    expect(formatTokenAmount("123456789012345678901")).toEqual("123,456,789,012,345,678,901");
  });

  it("preserves precision for large amounts with decimals", () => {
    expect(formatTokenAmount("123456789012345678901234567890", "6")).toEqual(
      "123,456,789,012,345,678,901,234.56789"
    );
  });

  it("preserves very small amounts beyond 20 decimals", () => {
    expect(formatTokenAmount("123", "30")).toEqual("0.000000000000000000000000000123");
  });

  it("falls back to no decimals when decimals are unsupported", () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(formatTokenAmount("123", "1000")).toEqual("123");
    warnSpy.mockRestore();
  });
});

describe("isTokenAmountWithinBalance", () => {
  const token = mockFA2Token(0, mockMnemonicAccount(0), 12_340_000, 4);

  it("accepts an amount up to a balance formatted with commas", () => {
    expect(isTokenAmountWithinBalance(token, "1234")).toBe(true);
    expect(isTokenAmountWithinBalance(token, "1234.0000")).toBe(true);
  });

  it("rejects an amount above the balance", () => {
    expect(isTokenAmountWithinBalance(token, "1235")).toBe(false);
  });
});

describe("getRealAmount", () => {
  it("returns the same amount for token with no decimals", () => {
    const fa2token: FA2Token = {
      type: "fa2",
      contract: "KT1QTcAXeefhJ3iXLurRt81WRKdv7YqyYFmo",
      tokenId: "123",
    };
    const amount = getRealAmount(fa2token, "10000");
    expect(amount).toEqual("10000");
  });

  it("returns the real amount for token with decimals", () => {
    const fa2token: FA2Token = {
      type: "fa2",
      contract: "KT1QTcAXeefhJ3iXLurRt81WRKdv7YqyYFmo",
      tokenId: "123",
      metadata: { decimals: "2" },
    };
    const amount = getRealAmount(fa2token, "10000");
    expect(amount).toEqual("1000000");
  });

  it("does not return the scientific notation for token with large number", () => {
    const fa2token: FA2Token = {
      type: "fa2",
      contract: "KT1QTcAXeefhJ3iXLurRt81WRKdv7YqyYFmo",
      tokenId: "123",
      metadata: { decimals: "18" },
    };
    const amount = getRealAmount(fa2token, "1000");
    expect(amount).toEqual("1000000000000000000000");
  });
});
