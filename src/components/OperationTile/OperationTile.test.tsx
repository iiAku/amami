import {
  contractCallFixture,
  delegationFixture,
  finalizeUnstakeFixture,
  mockMnemonicAccount,
  originationFixture,
  stakeFixture,
  tokenTransferFixture,
  transactionFixture,
  unstakeFixture,
} from "@amami/core";
import {
  type AmamiStore,
  addTestAccount,
  assetsActions,
  makeStore,
} from "@amami/state";
import { MAINNET } from "@amami/tezos";
import { type TzktCombinedOperation } from "@amami/tzkt";

import { OperationTile } from "./OperationTile";
import { OperationTileContext } from "./OperationTileContext";
import { render, screen, userEvent } from "../../mocks/testUtils";

const fixture = (operation: TzktCombinedOperation) => (
  <OperationTileContext.Provider value={{ mode: "page" }}>
    <OperationTile operation={operation} />
  </OperationTileContext.Provider>
);

let store: AmamiStore;

beforeEach(() => {
  store = makeStore();
});

describe("<OperationTile />", () => {
  it("renders Delegation", () => {
    render(fixture(delegationFixture()), { store });
    expect(screen.getByTestId("operation-tile-delegation")).toBeVisible();
  });

  it("renders Origination", () => {
    render(fixture(originationFixture()), { store });
    expect(screen.getByTestId("operation-tile-origination")).toBeVisible();
  });

  it("renders ContractCall", () => {
    render(fixture(contractCallFixture()), { store });
    expect(screen.getByTestId("operation-tile-contract-call")).toBeVisible();
  });

  it("renders Transaction", () => {
    render(fixture(transactionFixture()), { store });
    expect(screen.getByTestId("operation-tile-transaction")).toBeVisible();
  });

  it("renders Stake", () => {
    render(fixture(stakeFixture()), { store });
    expect(screen.getByTestId("operation-tile-stake")).toBeVisible();
  });

  it("renders Unstake", () => {
    render(fixture(unstakeFixture()), { store });
    expect(screen.getByTestId("operation-tile-unstake")).toBeVisible();
  });

  it("renders FinalizeUnstake", () => {
    render(fixture(finalizeUnstakeFixture()), { store });
    expect(screen.getByTestId("operation-tile-finalize-unstake")).toBeVisible();
  });

  describe("token transfer", () => {
    const tokenTransferTransaction = contractCallFixture({
      parameter: {
        entrypoint: "transfer",
        value: {},
      },
    });

    it("renders ContractCall if token transfer info is missing", () => {
      render(fixture(tokenTransferTransaction), { store });
      expect(screen.getByTestId("operation-tile-contract-call")).toBeVisible();
    });

    it("renders Transaction if token info is missing/incorrect", () => {
      vi.spyOn(console, "warn").mockImplementation(() => { });
      store.dispatch(
        assetsActions.updateTokenTransfers({
          network: MAINNET.name,
          transfers: [tokenTransferFixture({ token: {} as any })],
        })
      );

      render(fixture(tokenTransferTransaction), { store });
      expect(screen.getByTestId("operation-tile-transaction")).toBeVisible();
    });

    it("renders TokenTransfer", () => {
      store.dispatch(
        assetsActions.updateTokenTransfers({
          network: MAINNET.name,
          transfers: [tokenTransferFixture()],
        })
      );

      render(fixture(tokenTransferTransaction), { store });
      expect(screen.getByTestId("operation-tile-token-transfer")).toBeVisible();
    });

    describe("with multiple transfers", () => {
      const account = mockMnemonicAccount(0);
      const operation = contractCallFixture({
        bakerFee: 100,
        id: 56789,
        sender: { address: account.address.pkh },
      });
      const transfers = [1, 2, 3, 4].map(id =>
        tokenTransferFixture({ id, transactionId: operation.id })
      );

      beforeEach(() => {
        addTestAccount(store, account);
        store.dispatch(
          assetsActions.updateTokenTransfers({ network: MAINNET.name, transfers })
        );
      });

      it("renders the first three transfers and expands them in place", async () => {
        const user = userEvent.setup();
        render(fixture(operation), { store });

        expect(screen.getByTestId("operation-tile-token-transfer")).toBeVisible();
        expect(screen.queryByTestId("operation-tile-contract-call")).not.toBeInTheDocument();
        expect(screen.getAllByTestId("token-transfer-line")).toHaveLength(3);
        expect(screen.getAllByTestId("timestamp")).toHaveLength(1);
        expect(screen.getAllByTestId("fee")).toHaveLength(1);

        const expandButton = screen.getByRole("button", { name: "+1 more" });
        expect(expandButton).toHaveAttribute("aria-expanded", "false");

        await user.click(expandButton);

        expect(screen.getAllByTestId("token-transfer-line")).toHaveLength(4);
        const collapseButton = screen.getByRole("button", { name: "Show less" });
        expect(collapseButton).toHaveAttribute("aria-expanded", "true");

        await user.click(collapseButton);

        expect(screen.getAllByTestId("token-transfer-line")).toHaveLength(3);
      });

      it("does not render an expand button for three or fewer transfers", () => {
        store.dispatch(assetsActions.reset());
        store.dispatch(
          assetsActions.updateTokenTransfers({
            network: MAINNET.name,
            transfers: transfers.slice(0, 2),
          })
        );
        render(fixture(operation), { store });

        expect(screen.getAllByTestId("token-transfer-line")).toHaveLength(2);
        expect(screen.queryByRole("button", { name: /more|less/i })).not.toBeInTheDocument();
      });
    });

    it("renders TokenTransfer when the operation is a token transfer", () => {
      render(fixture(tokenTransferFixture()), { store });
      expect(screen.getByTestId("operation-tile-token-transfer")).toBeVisible();
    });

    it("renders nothing if token is invalid", () => {
      vi.spyOn(console, "warn").mockImplementation(() => { });

      render(fixture(tokenTransferFixture({ token: {} as any })), { store });
      expect(screen.queryByTestId(/operation-tile/)).not.toBeInTheDocument();
    });
  });
});
