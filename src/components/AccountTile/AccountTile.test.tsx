import {
  mockLedgerAccount,
  mockMnemonicAccount,
  mockMultisigAccount,
  mockNFTRaw,
  mockNativeMultisigAccount,
  rawAccountFixture,
} from "@amami/core";
import {
  type AmamiStore,
  addTestAccount,
  assetsActions,
  makeStore,
  multisigsActions,
  tokensActions,
} from "@amami/state";
import { MAINNET, getIPFSurl } from "@amami/tezos";
import { multisigOperationFixture } from "@amami/multisig";
import { type RawTzktTokenBalance } from "@amami/tzkt";

import {
  AccountTile,
  accountIconGradient,
  contactIconGradient,
  gradientFromColor,
} from "./AccountTile";
import { act, fireEvent, render, screen, userEvent } from "../../mocks/testUtils";

const THUMBNAIL_CID = "QmYmJEVEeMF32gGWhcYhZtQv6oYkFherg55DttuVh2y379";

beforeEach(() => localStorage.clear());

const withThumbnail = (balance: RawTzktTokenBalance) => {
  balance.token.metadata.thumbnailUri = `ipfs://${THUMBNAIL_CID}`;
  return balance;
};

let store: AmamiStore;

beforeEach(() => {
  store = makeStore();
});

describe("<AccountTile />", () => {
  describe.each([
    {
      iconTestId: "identicon",
      account: mockMnemonicAccount(0),
    },
    {
      iconTestId: "ledger-icon",
      account: mockLedgerAccount(0),
    },
    {
      iconTestId: "key-icon",
      account: mockMultisigAccount(0),
    },
  ])("$account.type account", ({ iconTestId, account }) => {
    beforeEach(() => addTestAccount(store, account));

    it("renders icon", () => {
      render(<AccountTile account={account} />, { store });

      expect(screen.getByTestId(iconTestId)).toBeInTheDocument();
    });

    it("renders label", () => {
      render(<AccountTile account={account} />, { store });

      expect(screen.getByText(account.label)).toBeInTheDocument();
    });

    describe("account selection", () => {
      const testId = `account-tile-${account.address.pkh}`;

      it("is not selected if nothing has been selected", () => {
        render(<AccountTile account={account} />, { store });

        expect(screen.getByTestId(testId, { exact: true })).toBeInTheDocument();
        expect(screen.queryByTestId(`${testId}-selected`)).not.toBeInTheDocument();
      });

      it("is not selected if another account is selected", () => {
        render(<AccountTile account={account} isSelected={false} />, { store });

        expect(screen.getByTestId(testId, { exact: true })).toBeInTheDocument();
        expect(screen.queryByTestId(`${testId}-selected`)).not.toBeInTheDocument();
      });

      it("is highlighted when selected", () => {
        render(<AccountTile account={account} isSelected />, { store });

        expect(screen.queryByTestId(testId, { exact: true })).not.toBeInTheDocument();
        expect(screen.getByTestId(`${testId}-selected`)).toBeInTheDocument();
      });

      it("calls the onSelect callback on a click", async () => {
        const user = userEvent.setup();
        const spy = vi.fn();

        render(<AccountTile account={account} onSelect={spy} />, { store });

        await act(() => user.click(screen.getByTestId("account-tile-container")));

        expect(spy).toHaveBeenCalledWith(account);
      });
    });

    describe("NFTs", () => {
      it("does not select the account when clicking an NFT preview", async () => {
        const user = userEvent.setup();
        const balances = [withThumbnail(mockNFTRaw(0, account.address.pkh))];
        store.dispatch(assetsActions.updateTokenBalance(balances));
        store.dispatch(
          tokensActions.addTokens({ network: MAINNET, tokens: balances.map(b => b.token) })
        );
        const spy = vi.fn();

        render(<AccountTile account={account} onSelect={spy} />, { store });

        await act(() => user.click(screen.getByTestId("nft-link")));

        expect(spy).not.toHaveBeenCalled();
      });

      it("doesn't render NFTs if none are owned by the account", () => {
        render(<AccountTile account={account} />, { store });

        expect(screen.queryByTestId("nfts-list")).not.toBeInTheDocument();
      });

      it("renders NFTs if there are any", () => {
        const balances = [
          withThumbnail(mockNFTRaw(0, account.address.pkh)),
          withThumbnail(mockNFTRaw(1, account.address.pkh)),
        ];
        store.dispatch(assetsActions.updateTokenBalance(balances));
        store.dispatch(
          tokensActions.addTokens({ network: MAINNET, tokens: balances.map(b => b.token) })
        );

        render(<AccountTile account={account} />, { store });

        expect(screen.getByTestId("nfts-list")).toBeInTheDocument();
        const nftImage = screen.getAllByTestId("nft-link")[0].querySelector("img")!;
        expect(nftImage).toHaveClass("block-full", "inline-full", "object-cover");
        expect(nftImage).toHaveAttribute(
          "src",
          getIPFSurl(`ipfs://${THUMBNAIL_CID}`)
        );
      });

      it("doesn't render NFTs without a trusted thumbnail", () => {
        const balances = [mockNFTRaw(0, account.address.pkh)];
        store.dispatch(assetsActions.updateTokenBalance(balances));
        store.dispatch(
          tokensActions.addTokens({ network: MAINNET, tokens: balances.map(b => b.token) })
        );

        render(<AccountTile account={account} />, { store });

        expect(screen.queryByTestId("nfts-list")).not.toBeInTheDocument();
      });

      it("doesn't render on-chain NFTs", () => {
        const balance = withThumbnail(mockNFTRaw(0, account.address.pkh));
        balance.token.metadata.artifactUri = "data:image/png;base64,AAAA";
        balance.token.metadata.thumbnailUri = "data:image/png;base64,AAAA";
        const balances = [balance];
        store.dispatch(assetsActions.updateTokenBalance(balances));
        store.dispatch(
          tokensActions.addTokens({ network: MAINNET, tokens: balances.map(b => b.token) })
        );

        render(<AccountTile account={account} />, { store });

        expect(screen.queryByTestId("nfts-list")).not.toBeInTheDocument();
      });

      it("hides an NFT if its thumbnail fails to load", () => {
        const balances = [withThumbnail(mockNFTRaw(0, account.address.pkh))];
        store.dispatch(assetsActions.updateTokenBalance(balances));
        store.dispatch(
          tokensActions.addTokens({ network: MAINNET, tokens: balances.map(b => b.token) })
        );

        render(<AccountTile account={account} />, { store });

        const nftImage = screen.getByTestId("nft-link").querySelector("img")!;
        fireEvent.error(nftImage);

        expect(screen.queryByTestId("nft-link")).not.toBeInTheDocument();
        expect(screen.queryByTestId("nfts-list")).not.toBeInTheDocument();
      });

      it("renders a show more icon if there are more than 6 NFTs", () => {
        const balances = [];

        for (let i = 0; i < 7; i++) {
          const nextTokenBalance = withThumbnail(mockNFTRaw(0, account.address.pkh));
          nextTokenBalance.token.tokenId = String(i);
          balances.push(nextTokenBalance);
        }

        store.dispatch(assetsActions.updateTokenBalance(balances));
        store.dispatch(
          tokensActions.addTokens({ network: MAINNET, tokens: balances.map(b => b.token) })
        );

        render(<AccountTile account={account} />, { store });

        expect(screen.getByTestId("nfts-list")).toBeInTheDocument();
        expect(screen.getAllByTestId("nft-link")).toHaveLength(6);
        expect(screen.getByTestId("show-more-nfts-link")).toHaveAttribute(
          "href",
          `#/home/${account.address.pkh}?tab=nfts`
        );
      });

      it("renders NFTs sorted by lastLevel desc", () => {
        const balances: RawTzktTokenBalance[] = [
          withThumbnail(mockNFTRaw(0, account.address.pkh, { lastLevel: 1 })), // TOKEN 2
          withThumbnail(mockNFTRaw(0, account.address.pkh, { lastLevel: 2 })), // TOKEN 1
          withThumbnail(mockNFTRaw(0, account.address.pkh, { lastLevel: 3 })), // TOKEN 0
        ];

        for (let i = 0; i < balances.length; i++) {
          balances[i].token.tokenId = String(balances.length - i - 1);
        }

        store.dispatch(assetsActions.updateTokenBalance(balances));
        store.dispatch(
          tokensActions.addTokens({ network: MAINNET, tokens: balances.map(b => b.token) })
        );

        render(<AccountTile account={account} />, { store });

        expect(screen.getByTestId("nfts-list")).toBeInTheDocument();
        const urlPrefix = `#/home/${account.address.pkh}/${balances[0].token.contract.address}`;
        expect(screen.getAllByTestId("nft-link").map(el => el.getAttribute("href"))).toEqual([
          `${urlPrefix}:0`,
          `${urlPrefix}:1`,
          `${urlPrefix}:2`,
        ]);
      });
    });
  });

  describe("staked balance", () => {
    const account = mockMnemonicAccount(0);

    beforeEach(() => addTestAccount(store, account));

    it("shows Delegated when there is no staked tez and the account is delegated", () => {
      store.dispatch(
        assetsActions.updateAccountStates([
          rawAccountFixture({ address: account.address.pkh, stakedBalance: 0 }),
        ])
      );

      render(<AccountTile account={account} />, { store });

      expect(screen.queryByTestId("staked-balance")).not.toBeInTheDocument();
      expect(screen.getByTestId("is-delegated")).toHaveTextContent("Delegated");
    });

    it("replaces Delegated when the account has staked tez", () => {
      store.dispatch(
        assetsActions.updateAccountStates([
          rawAccountFixture({
            address: account.address.pkh,
            balance: 2234000,
            stakedBalance: 1234000,
          }),
        ])
      );

      render(<AccountTile account={account} />, { store });

      expect(screen.getByTestId("balance")).toHaveTextContent("1 ꜩ");
      expect(screen.getByTestId("balance")).toHaveClass("font-mono");
      expect(screen.getByTestId("staked-balance")).toHaveTextContent("Staked: 1.234 ꜩ");
      expect(screen.getByTestId("staked-balance").querySelector(".font-mono")).toHaveTextContent(
        "1.234 ꜩ"
      );
      expect(screen.queryByTestId("is-delegated")).not.toBeInTheDocument();
    });

    it("does not show Delegated when the account is not delegated", () => {
      store.dispatch(
        assetsActions.updateAccountStates([
          rawAccountFixture({
            address: account.address.pkh,
            delegate: null,
            stakedBalance: 0,
          }),
        ])
      );

      render(<AccountTile account={account} />, { store });

      expect(screen.queryByTestId("staked-balance")).not.toBeInTheDocument();
      expect(screen.getByTestId("is-delegated")).not.toHaveTextContent("Delegated");
    });
  });
});

describe("pending multisig operations", () => {
  it("shows the pending badge on a multisig tile", () => {
    const account = mockMultisigAccount(0);
    addTestAccount(store, account);
    store.dispatch(multisigsActions.setPendingOperations([multisigOperationFixture]));

    render(<AccountTile account={account} />, { store });

    expect(screen.getByTestId("pending-multisig-badge")).toHaveTextContent("1 pending");
  });

  it("does not show the badge for other account types", () => {
    const account = mockMnemonicAccount(0);
    addTestAccount(store, account);

    render(<AccountTile account={account} />, { store });

    expect(screen.queryByTestId("pending-multisig-badge")).not.toBeInTheDocument();
  });
});

describe("native multisig setup badge", () => {
  it("shows the incomplete setup status next to the account", () => {
    const native = mockNativeMultisigAccount(0, {
      proof: undefined,
      setup: {
        role: "participant",
        stage: "generate-proof-fragment",
        networkName: "mainnet",
        chainId: "NetX",
      },
    });
    render(<AccountTile account={native} />, { store });

    expect(screen.getByTestId("native-multisig-setup-badge")).toHaveTextContent(
      "Incomplete proof"
    );
  });

  it("hides the badge for a ready multisig", () => {
    const native = mockNativeMultisigAccount(0, { proof: "BLsigProof" });
    render(<AccountTile account={native} />, { store });

    expect(screen.queryByTestId("native-multisig-setup-badge")).not.toBeInTheDocument();
  });
});

describe("accountIconGradient", () => {
  it("builds a valid alpha color for CSS variable based colors", () => {
    const gradient = gradientFromColor("var(--color-gray-450)", { radius: "120px" });

    expect(gradient).toContain("color-mix(in srgb, var(--color-gray-450) 37.65%, transparent)");
    expect(gradient).not.toContain("var(--color-gray-450)60");
    expect(gradient).toContain("var(--color-gray-900)");
  });

  it("colors every account type with its identicon color", () => {
    const ledger = accountIconGradient({ account: mockLedgerAccount(0), radius: "120px" });
    const multisig = accountIconGradient({ account: mockMultisigAccount(0), radius: "120px" });

    expect(ledger).toMatch(/#[0-9a-f]{6}60/);
    expect(multisig).toMatch(/#[0-9a-f]{6}60/);
  });

  it("keeps the hex alpha format for identicon colors", () => {
    const gradient = accountIconGradient({ account: mockMnemonicAccount(0), radius: "100px" });

    expect(gradient).toMatch(/#[0-9a-f]{6}60/);
  });
});

describe("contactIconGradient", () => {
  it("uses the address identicon color", () => {
    const pkh = mockMnemonicAccount(0).address.pkh;
    const gradient = contactIconGradient({ pkh, radius: "100px" });

    expect(gradient).toMatch(/#[0-9a-f]{6}60/);
    expect(gradient).toContain("var(--color-gray-900)");
  });
});
