import {
  estimate,
  mockImplicitAccount,
  mockMultisigAccount,
  mockNativeMultisigAccount,
} from "@amami/core";
import { multisigPendingOpsFixtures } from "@amami/multisig";
import {
  type AmamiStore,
  addTestAccount,
  makeStore,
  multisigsActions,
} from "@amami/state";
import { executeParams } from "@amami/test-utils";
import {
  type TzktCombinedOperation,
  getCombinedOperations,
  getRelatedTokenTransfers,
} from "@amami/tzkt";

import { AssetsPanel } from "./AssetsPanel";
import { render, screen, waitFor } from "../../../mocks/testUtils";

vi.mock("@amami/core", async () => ({
  ...(await vi.importActual("@amami/core")),
  estimate: vi.fn(),
}));

vi.mock("@amami/tzkt", async () => ({
  ...(await vi.importActual("@amami/tzkt")),
  getCombinedOperations: vi.fn(),
  getRelatedTokenTransfers: vi.fn(),
}));

const isAccountRevealedOnChainMock = vi.hoisted(() => vi.fn());

vi.mock("@amami/tezos", async () => ({
  ...(await vi.importActual("@amami/tezos")),
  isAccountRevealedOnChain: isAccountRevealedOnChainMock,
}));

let store: AmamiStore;

beforeEach(() => {
  store = makeStore();
  isAccountRevealedOnChainMock.mockReset().mockResolvedValue(false);
});

describe("<AssetsPanel />", () => {
  describe("multisig account", () => {
    it("shows a skeleton while operations are loading", async () => {
      let resolveOperations: ((operations: TzktCombinedOperation[]) => void) | undefined;
      const operationsPromise = new Promise<TzktCombinedOperation[]>(resolve => {
        resolveOperations = resolve;
      });
      vi.mocked(getCombinedOperations).mockReturnValue(operationsPromise);
      vi.mocked(getRelatedTokenTransfers).mockResolvedValue([]);

      render(<AssetsPanel account={mockMultisigAccount(0)} nfts={[]} tokens={[]} />, { store });

      expect(await screen.findByTestId("operations-skeleton")).toBeVisible();

      resolveOperations?.([]);
      await waitFor(() =>
        expect(screen.queryByTestId("operations-skeleton")).not.toBeInTheDocument()
      );
    });

    it("hides pending tab when no pending operations", async () => {
      vi.mocked(getCombinedOperations).mockResolvedValue([]);
      vi.mocked(getRelatedTokenTransfers).mockResolvedValue([]);

      const multisigAccount = mockMultisigAccount(0);
      render(<AssetsPanel account={multisigAccount} nfts={[]} tokens={[]} />, { store });
      await screen.findByTestId("account-card-operations-tab");

      expect(screen.queryByTestId("account-card-pending-tab-panel")).not.toBeInTheDocument();
    });

    it("displays pending tab when pending operations are present", async () => {
      vi.mocked(getCombinedOperations).mockResolvedValue([]);
      vi.mocked(getRelatedTokenTransfers).mockResolvedValue([]);

      vi.mocked(estimate).mockResolvedValueOnce({
        type: "implicit",
        operations: [],
        sender: mockImplicitAccount(0),
        signer: mockImplicitAccount(0),
        estimates: [executeParams()],
      });
      const multisig = {
        ...mockMultisigAccount(0),
        pendingOperationsBigmapId: 3,
      };
      store.dispatch(
        multisigsActions.setMultisigs({ multisigs: [multisig], reservedLabels: [] })
      );
      store.dispatch(multisigsActions.setPendingOperations(multisigPendingOpsFixtures));

      render(<AssetsPanel account={multisig} nfts={[]} tokens={[]} />, { store });
      await screen.findByTestId("account-card-operations-tab");

      expect(screen.getByTestId("account-card-pending-tab-panel")).toBeInTheDocument();
    });
  });

  describe("native multisig account", () => {
    it("shows the reveal prompt while the multisig is not revealed on chain", async () => {
      const native = mockNativeMultisigAccount(0, { proof: undefined });
      addTestAccount(store, native);
      isAccountRevealedOnChainMock.mockResolvedValue(false);

      render(<AssetsPanel account={native} nfts={[]} tokens={[]} />, { store });

      expect(await screen.findByTestId("collect-native-proof-button")).toBeVisible();
      expect(isAccountRevealedOnChainMock).toHaveBeenCalledWith(
        native.address.pkh,
        expect.anything()
      );
    });

    it("hides the reveal prompt when the multisig is already revealed on chain", async () => {
      const native = mockNativeMultisigAccount(0, { proof: undefined });
      addTestAccount(store, native);
      isAccountRevealedOnChainMock.mockResolvedValue(true);

      render(<AssetsPanel account={native} nfts={[]} tokens={[]} />, { store });

      await waitFor(() =>
        expect(screen.queryByTestId("collect-native-proof-button")).not.toBeInTheDocument()
      );
      expect(screen.getByTestId("account-card-operations-tab-panel")).toBeVisible();
    });

    it("does not query the chain when the local proof exists", async () => {
      const native = mockNativeMultisigAccount(0, { proof: "BLsigProof" });
      addTestAccount(store, native);

      render(<AssetsPanel account={native} nfts={[]} tokens={[]} />, { store });

      await screen.findByTestId("account-card-operations-tab");
      expect(screen.queryByTestId("collect-native-proof-button")).not.toBeInTheDocument();
      expect(isAccountRevealedOnChainMock).not.toHaveBeenCalled();
    });
  });

  describe("initial tab", () => {
    it("selects the requested tab instead of the default one", async () => {
      vi.mocked(getCombinedOperations).mockResolvedValue([]);
      vi.mocked(getRelatedTokenTransfers).mockResolvedValue([]);

      render(
        <AssetsPanel account={mockImplicitAccount(0)} initialTab="nfts" nfts={[]} tokens={[]} />,
        { store }
      );
      await screen.findByTestId("account-card-nfts-tab");

      expect(screen.getByTestId("account-card-nfts-tab-panel")).toBeVisible();
      expect(screen.getByTestId("account-card-operations-tab-panel")).not.toBeVisible();
    });
  });
});
