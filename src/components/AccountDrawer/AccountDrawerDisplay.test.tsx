import {
  mockBlsSecretKeyAccount,
  mockFA1TokenRaw,
  mockImplicitAccount,
  mockMnemonicAccount,
  mockMultisigAccount,
  mockNFTToken,
  mockNativeMultisigAccount,
  rawAccountFixture,
} from "@amami/core";
import { useAccountRewards, useGetOperations } from "@amami/data-polling";
import { type Multisig, multisigOperationFixture, multisigsFixture } from "@amami/multisig";
import {
  type AmamiStore,
  addTestAccount,
  assetsSlice,
  makeStore,
  multisigsActions,
  networksActions,
  tokensActions,
} from "@amami/state";
import { hedgehoge, tzBtsc, uUSD } from "@amami/test-utils";
import {
  GHOSTNET,
  MAINNET,
  formatPkh,
  mockBlsAddressB,
  mockBlsProofB,
  mockBlsPublicKeyB,
  truncateMiddle,
} from "@amami/tezos";
import { type TzktCombinedOperation, mockTzktTezTransfer } from "@amami/tzkt";

import {
  act,
  dynamicModalContextMock,
  render,
  screen,
  userEvent,
  waitFor,
  within,
} from "../../mocks/testUtils";

import { AccountCard } from ".";
import { NativeMultisigRequestWizardModal } from "../SendFlow/Multisig/Wizard/NativeMultisigRequestWizardModal";

const { updateAccountStates, updateTokenBalance } = assetsSlice.actions;

const selectedAccount = mockMnemonicAccount(0);
const pkh = selectedAccount.address.pkh;

let store: AmamiStore;

vi.mock("@amami/data-polling");

const isAccountRevealedOnChainMock = vi.hoisted(() => vi.fn());

vi.mock("@amami/tezos", async () => ({
  ...(await vi.importActual("@amami/tezos")),
  isAccountRevealedOnChain: isAccountRevealedOnChainMock,
}));

beforeEach(() => {
  store = makeStore();
  isAccountRevealedOnChainMock.mockReset().mockResolvedValue(false);
  vi.mocked(useAccountRewards).mockReturnValue({
    cycles: [],
    hasMoreCycles: false,
    isFirstLoad: false,
    isLoadingMoreCycles: false,
    loadMoreCycles: vi.fn(),
  });
  vi.mocked(useGetOperations).mockReturnValue({
    operations: [
      {
        ...mockTzktTezTransfer(pkh, mockImplicitAccount(1).address.pkh, 1000000),
        id: 1,
      },
      {
        ...mockTzktTezTransfer(mockImplicitAccount(2).address.pkh, pkh, 2000000),
        id: 2,
      },
    ] as TzktCombinedOperation[],
    hasMore: false,
    isFirstLoad: false,
    isLoading: false,
    loadMore: vi.fn(),
  });
  store.dispatch(networksActions.setCurrent(MAINNET));
  addTestAccount(store, selectedAccount);
  addTestAccount(store, mockMnemonicAccount(1));
});

describe("<AccountDrawerDisplay />", () => {
  it("displays account name", async () => {
    render(<AccountCard accountPkh={pkh} />, { store });

    await waitFor(() =>
      expect(screen.getByRole("heading", { name: selectedAccount.label })).toBeVisible()
    );
  });

  it("displays the full account address without a pill", async () => {
    render(<AccountCard accountPkh={pkh} />, { store });

    const header = screen.getByTestId("account-drawer-header");
    const address = await within(header).findByText(truncateMiddle(pkh, 21), { exact: true });
    expect(address).toBeVisible();
    expect(address).toHaveClass("font-mono");
    expect(within(header).queryByTestId("address-pill")).not.toBeInTheDocument();
  });

  it("stretches the account image from the name to the balance", async () => {
    store.dispatch(updateAccountStates([rawAccountFixture({ address: pkh, balance: 1234554321 })]));

    render(<AccountCard accountPkh={pkh} />, { store });

    const header = screen.getByTestId("account-drawer-header");
    const image = await within(header).findByTestId("identicon");
    expect(image).toHaveStyle({ height: "100%" });
    expect(within(header).getByText("1,234.554321 ꜩ")).toBeVisible();
    expect(header).toHaveClass("items-stretch");
    expect(screen.getByTestId("account-drawer-avatar")).toHaveClass(
      "relative",
      "shrink-0",
      "inline-18",
      "min-block-18"
    );
    expect(screen.getByTestId("account-drawer-header-info")).toHaveClass("justify-center");
  });

  it('displays "Buy Tez" button', async () => {
    render(<AccountCard accountPkh={pkh} />, { store });

    await waitFor(() => expect(screen.getByText("Buy Tez")).toBeVisible());
  });

  it("provides clear, keyboard-accessible quick actions", async () => {
    render(<AccountCard accountPkh={pkh} />, { store });

    expect(await screen.findByRole("button", { name: "Send" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Receive" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Buy Tez" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Delegate" })).toBeVisible();
  });

  it("places the close control in the account header", async () => {
    render(<AccountCard accountPkh={pkh} onCloseDrawer={vi.fn()} />, { store });

    expect(await screen.findByTestId("close-drawer-button")).toBeVisible();
  });

  it("displays account tez balance", async () => {
    store.dispatch(updateAccountStates([rawAccountFixture({ address: pkh, balance: 1234554321 })]));

    render(<AccountCard accountPkh={pkh} />, { store });

    await waitFor(() => {
      const balance = screen.getByText("1,234.554321 ꜩ");
      expect(balance).toBeVisible();
      expect(balance).toHaveClass("font-mono");
    });
  });

  describe("tzkt link", () => {
    beforeEach(() => store.dispatch(networksActions.setCurrent(GHOSTNET)));

    it("is displayed", async () => {
      render(<AccountCard accountPkh={pkh} />, { store });
      await waitFor(() => expect(screen.getByTestId("asset-panel-tablist")).toBeVisible());

      const tzktLink = within(screen.getByTestId("asset-panel-tablist")).getByRole("link", {
        name: "View on TzKT",
      });
      expect(tzktLink).toBeVisible();
    });

    it("opens correct page according to selected network", async () => {
      render(<AccountCard accountPkh={pkh} />, { store });
      await waitFor(() => expect(screen.getByTestId("asset-panel-tablist")).toBeVisible());

      const tzktLink = within(screen.getByTestId("asset-panel-tablist")).getByRole("link", {
        name: "View on TzKT",
      });
      const expectedLink = "https://ghostnet.tzkt.io/" + pkh;
      expect(tzktLink).toHaveProperty("href", expectedLink);
    });

    it("is updated on network change", async () => {
      render(<AccountCard accountPkh={pkh} />, { store });
      await waitFor(() => expect(screen.getByTestId("asset-panel-tablist")).toBeVisible());

      await act(() => store.dispatch(networksActions.setCurrent(MAINNET)));

      const tzktLink = within(screen.getByTestId("asset-panel-tablist")).getByRole("link", {
        name: "View on TzKT",
      });
      const expectedLink = "https://tzkt.io/" + pkh;
      expect(tzktLink).toHaveProperty("href", expectedLink);
    });
  });

  describe("Rename", () => {
    it("updates account name", async () => {
      const user = userEvent.setup();
      render(<AccountCard accountPkh={pkh} />, { store });
      await waitFor(() => expect(screen.getByTestId("asset-panel-tablist")).toBeVisible());

      await act(() => user.click(screen.getByTestId("popover-cta")));
      await act(() => user.click(screen.getByText("Rename")));
      await act(() => user.clear(screen.getByLabelText("Account name")));
      await act(() => user.type(screen.getByLabelText("Account name"), "New account name"));
      await act(() => user.tab());
      await waitFor(() => expect(screen.getByRole("button", { name: "Save" })).toBeEnabled());
      await act(() => user.click(screen.getByRole("button", { name: "Save" })));

      await waitFor(() =>
        expect(screen.queryByRole("heading", { name: "Edit Name" })).not.toBeInTheDocument()
      );
      expect(screen.getByRole("heading", { name: "New account name" })).toBeVisible();
    });
  });

  describe("native multisig account", () => {
    const native = mockNativeMultisigAccount(0, { proof: undefined });

    beforeEach(() => addTestAccount(store, native));

    it("disables operations and shows a setup hint when not revealed", async () => {
      isAccountRevealedOnChainMock.mockResolvedValue(false);
      render(<AccountCard accountPkh={native.address.pkh} />, { store });

      const sendButton = await screen.findByRole("button", { name: "Send" });
      await waitFor(() => expect(sendButton).toBeDisabled());
      expect(screen.getByRole("button", { name: "Delegate" })).toBeDisabled();
      expect(screen.getByTestId("native-multisig-setup-blocked-hint")).toHaveTextContent(
        "Complete the multisig setup before sending operations."
      );
      expect(screen.queryByTestId("native-multisig-setup-wizard")).not.toBeInTheDocument();
      expect(isAccountRevealedOnChainMock).toHaveBeenCalledWith(
        native.address.pkh,
        expect.anything()
      );
    });

    it("allows Send when the multisig is already revealed on chain", async () => {
      const user = userEvent.setup();
      isAccountRevealedOnChainMock.mockResolvedValue(true);
      render(<AccountCard accountPkh={native.address.pkh} />, { store });

      const sendButton = await screen.findByRole("button", { name: "Send" });
      await waitFor(() => expect(sendButton).toBeEnabled());
      expect(
        screen.queryByTestId("native-multisig-setup-blocked-hint")
      ).not.toBeInTheDocument();
      await act(() => user.click(sendButton));

      expect(await screen.findByPlaceholderText("0.000000")).toBeInTheDocument();
    });

    it("shows Sign request disabled when no local tz4 signer matches", async () => {
      render(<AccountCard accountPkh={native.address.pkh} />, { store });

      const signRequest = await screen.findByRole("button", { name: "Sign request" });
      expect(signRequest).toBeDisabled();
      expect(screen.queryByText("Buy Tez")).not.toBeInTheDocument();
      expect(screen.getByTestId("native-multisig-sign-request-hint")).toHaveTextContent(
        "Import a tz4 account that is a signer in this multisig to sign requests."
      );
    });

    it("opens the participant signing request wizard when a local tz4 signer matches", async () => {
      const user = userEvent.setup();
      const signer = mockBlsSecretKeyAccount("BLS Two", {
        address: mockBlsAddressB(),
        pk: mockBlsPublicKeyB,
        proof: mockBlsProofB,
      });
      addTestAccount(store, signer);
      dynamicModalContextMock.openWith.mockClear();
      render(<AccountCard accountPkh={native.address.pkh} />, { store });

      const signRequest = await screen.findByRole("button", { name: "Sign request" });
      expect(signRequest).toBeEnabled();
      expect(
        screen.queryByTestId("native-multisig-sign-request-hint")
      ).not.toBeInTheDocument();
      await act(() => user.click(signRequest));

      expect(dynamicModalContextMock.openWith).toHaveBeenCalledWith(
        <NativeMultisigRequestWizardModal
          preferredPkh={signer.address.pkh}
          role="participant"
        />,
        { size: "lg" }
      );
    });
  });

  describe("Operations tab", () => {
    it("is selected by default", async () => {
      render(<AccountCard accountPkh={pkh} />, { store });

      await screen.findByTestId("account-card-operations-tab");

      expect(screen.getByTestId("account-card-operations-tab-panel")).toBeVisible();
    });

    it("contains correct operations data", async () => {
      render(<AccountCard accountPkh={pkh} />, { store });

      const operations = await screen.findAllByTestId(/^operation-tile/);
      expect(operations).toHaveLength(2);
      expect(operations[0]).toHaveTextContent("- 1 ꜩ");
      expect(operations[1]).toHaveTextContent("+ 2 ꜩ");
    });
  });

  describe("Delegation tab", () => {
    const SELECTED_ACCOUNT_BALANCE = 33200000000;

    beforeEach(() =>
      store.dispatch(
        updateAccountStates([
          rawAccountFixture({ address: pkh, balance: SELECTED_ACCOUNT_BALANCE }),
        ])
      )
    );

    it("is not selected by default", async () => {
      render(<AccountCard accountPkh={pkh} />, { store });

      await screen.findByTestId("account-card-earn-tab");

      expect(screen.getByTestId("account-card-earn-tab-panel")).not.toBeVisible();
    });

    it('opens on "Delegation" tab click', async () => {
      const user = userEvent.setup();
      render(<AccountCard accountPkh={pkh} />, { store });
      await screen.findByTestId("account-card-earn-tab");

      await act(() => user.click(screen.getByTestId("account-card-earn-tab")));

      expect(screen.getByTestId("account-card-earn-tab-panel")).toBeVisible();
    });
  });

  describe("NFTs tab", () => {
    const mockNft = mockNFTToken(0, pkh);

    beforeEach(() => {
      store.dispatch(updateTokenBalance([mockNft]));
      store.dispatch(
        tokensActions.addTokens({
          network: MAINNET,
          tokens: [mockNft.token],
        })
      );
    });

    it("is not selected by default", async () => {
      render(<AccountCard accountPkh={pkh} />, { store });
      await screen.findByTestId("account-card-nfts-tab");

      expect(screen.getByTestId("account-card-nfts-tab-panel")).not.toBeVisible();
    });

    it("is selected when the drawer opens on the NFTs tab", async () => {
      render(<AccountCard accountPkh={pkh} initialAssetsTab="nfts" />, { store });
      await screen.findByTestId("account-card-nfts-tab");

      expect(screen.getByTestId("account-card-nfts-tab-panel")).toBeVisible();
      expect(screen.getByTestId("account-card-operations-tab-panel")).not.toBeVisible();
    });

    it('opens on "NFTs" tab click', async () => {
      const user = userEvent.setup();
      render(<AccountCard accountPkh={pkh} />, { store });
      await screen.findByTestId("account-card-nfts-tab");

      await act(() => user.click(screen.getByTestId("account-card-nfts-tab")));

      expect(screen.getByTestId("account-card-nfts-tab-panel")).toBeVisible();
    });

    it("contains correct NFTs data", async () => {
      const user = userEvent.setup();
      render(<AccountCard accountPkh={pkh} />, { store });
      await screen.findByTestId("account-card-nfts-tab");

      await act(() => user.click(screen.getByTestId("account-card-nfts-tab")));

      expect(screen.queryAllByTestId("account-card-nfts-tab")).toHaveLength(1);
    });
  });

  describe("Tokens tab", () => {
    const tokens = [
      hedgehoge(selectedAccount.address),
      tzBtsc(selectedAccount.address),
      uUSD(selectedAccount.address),
      mockFA1TokenRaw(1, pkh, 123),
    ];

    const expectedTokensAttributes = [
      { name: "Hedgehoge", balance: "10,000" },
      { name: "tzBTC", balance: "0.00002205" },
      { name: "FA1.2 token", balance: "123" },
      { name: "youves uUSD", balance: "0.01921875" },
    ];

    beforeEach(() => {
      store.dispatch(updateTokenBalance(tokens));
      store.dispatch(
        tokensActions.addTokens({
          network: MAINNET,
          tokens: tokens.map(t => t.token),
        })
      );
    });

    it("is not selected by default", async () => {
      render(<AccountCard accountPkh={pkh} />, { store });
      await screen.findByTestId("account-card-tokens-tab");

      expect(screen.getByTestId("account-card-tokens-tab-panel")).not.toBeVisible();
    });

    it('opens on "Tokens" tab click', async () => {
      const user = userEvent.setup();
      render(<AccountCard accountPkh={pkh} />, { store });
      await screen.findByTestId("account-card-tokens-tab");

      await act(() => user.click(screen.getByTestId("account-card-tokens-tab")));

      expect(screen.getByTestId("account-card-tokens-tab-panel")).toBeVisible();
    });

    it("contains correct tokens data", async () => {
      render(<AccountCard accountPkh={pkh} />, { store });

      const tokenTiles = screen.getAllByTestId("token-tile");
      await waitFor(() => expect(tokenTiles).toHaveLength(expectedTokensAttributes.length));
      for (let i = 0; i < expectedTokensAttributes.length; i++) {
        const { getByTestId } = within(tokenTiles[i]);
        expect(getByTestId("token-name")).toHaveTextContent(expectedTokensAttributes[i].name);
        expect(getByTestId("token-balance")).toHaveTextContent(expectedTokensAttributes[i].balance);
      }
    });
  });

  describe("for multisig account", () => {
    const multisigAccount = { ...mockMultisigAccount(0), ...multisigsFixture[2] };

    beforeEach(() => {
      vi.mocked(useGetOperations).mockReturnValue({
        operations: [
          {
            ...mockTzktTezTransfer(pkh, multisigAccount.address.pkh, 1000000),
            id: 1,
          },
          {
            ...mockTzktTezTransfer(multisigAccount.address.pkh, pkh, 2000000),
            id: 2,
          },
        ] as TzktCombinedOperation[],
        hasMore: false,
        isFirstLoad: false,
        isLoading: false,
        loadMore: vi.fn(),
      });
      multisigsFixture.forEach(account => addTestAccount(store, account));
    });

    it('hides "Buy Tez" button', async () => {
      render(<AccountCard accountPkh={multisigAccount.address.pkh} />, { store });

      await waitFor(() => expect(screen.queryByText("Buy Tez")).not.toBeInTheDocument());
    });

    it("does not offer Sign request for contract multisigs", async () => {
      render(<AccountCard accountPkh={multisigAccount.address.pkh} />, { store });

      await screen.findByRole("button", { name: "Send" });
      expect(
        screen.queryByRole("button", { name: "Sign request" })
      ).not.toBeInTheDocument();
    });

    it("displays signers", async () => {
      render(<AccountCard accountPkh={multisigAccount.address.pkh} />, { store });
      await screen.findByTestId("multisig-tag-section");

      const signers = screen.getByTestId("multisig-tag-section");
      expect(signers).toBeInTheDocument();
      const { getByText } = within(signers);

      expect(getByText(formatPkh(multisigAccount.signers[0].pkh))).toBeInTheDocument();
    });

    it("displays pending operation if any", async () => {
      multisigsFixture.forEach(account => addTestAccount(store, account));
      store.dispatch(multisigsActions.setPendingOperations([multisigOperationFixture]));

      render(<AccountCard accountPkh={multisigAccount.address.pkh} />, { store });
      await screen.findByTestId("account-card-pending-tab-panel");

      const { getAllByTestId } = within(screen.getByTestId("account-card-pending-tab-panel"));
      const pendingOps = getAllByTestId(/multisig-pending-operation/i);
      expect(pendingOps).toHaveLength(1);
      expect(pendingOps[0]).toHaveTextContent(/-0.1 ꜩ/i);
      expect(pendingOps[0]).toHaveTextContent(/Send to:tz1UN.{1,3}oBUB3/i);
    });

    it("hides pending operations tab if there are none", async () => {
      const multisigWithNoOps: Multisig = {
        ...multisigsFixture[2],
        pendingOperationsBigmapId: 0,
      };
      addTestAccount(store, multisigWithNoOps);

      render(<AccountCard accountPkh={multisigAccount.address.pkh} />, { store });
      await screen.findByTestId("account-card-operations-tab");

      expect(screen.queryByTestId("account-card-pending-tab-panel")).not.toBeInTheDocument();
    });

    it("displays operations under operations tab if any", async () => {
      render(<AccountCard accountPkh={multisigAccount.address.pkh} />, { store });

      expect(screen.getByTestId("account-card-operations-tab")).toBeVisible();
      const operations = await screen.findAllByTestId(/^operation-tile/);
      expect(operations).toHaveLength(2);
      expect(operations[0]).toHaveTextContent("- 1 ꜩ");
      expect(operations[1]).toHaveTextContent("- 2 ꜩ");
    });
  });
});
