import {
  makeAccountOperations,
  mockImplicitAccount,
  mockMnemonicAccount,
  mockMultisigAccount,
  mockTezOperation,
} from "@amami/core";
import { type AmamiStore, addTestAccount, makeStore } from "@amami/state";
import { executeParams } from "@amami/test-utils";
import { TEZ } from "@amami/tezos";

import { SignPage } from "./SignPage";
import { render, screen, waitFor, within } from "../../../mocks/testUtils";

const account = mockImplicitAccount(0);
const operation = {
  ...makeAccountOperations(account, account, [mockTezOperation(0), mockTezOperation(1)]),
  estimates: [executeParams({ fee: 1234567 })],
};

let store: AmamiStore;

beforeEach(() => {
  store = makeStore();
  addTestAccount(store, mockMnemonicAccount(0));
});

describe("<SignPage />", () => {
  describe("fee", () => {
    it("displays the fee in tez", async () => {
      render(<SignPage initialOperations={operation} />, { store });

      await waitFor(() => expect(screen.getByTestId("fee")).toHaveTextContent(`1.234567 ${TEZ}`));
    });
  });

  describe("number of transactions", () => {
    it("displays the correct number of transactions", async () => {
      render(<SignPage initialOperations={operation} />, { store });

      await waitFor(() => expect(screen.getByTestId("transaction-length")).toHaveTextContent("2"));
    });
  });

  describe("network", () => {
    it("displays the current network", async () => {
      render(<SignPage initialOperations={operation} />, { store });

      expect(screen.getByTestId("network")).toHaveTextContent("Mainnet");
    });
  });

  describe("operations list", () => {
    it("displays each operation with its amount and recipient", async () => {
      render(<SignPage initialOperations={operation} />, { store });

      expect(await screen.findByTestId("batch-operation-list")).toBeInTheDocument();
      expect(screen.getAllByTestId("batch-operation")).toHaveLength(2);
      expect(screen.getAllByTestId("recipient")).toHaveLength(2);
      expect(screen.getByRole("heading", { name: `0.000001 ${TEZ}` })).toBeInTheDocument();
    });

    it("shows the multisig as sender and the signer separately", async () => {
      const signer = mockImplicitAccount(0);
      const multisig = mockMultisigAccount(1);
      const proposal = {
        ...makeAccountOperations(multisig, signer, [mockTezOperation(0)]),
        estimates: [executeParams()],
      };

      render(<SignPage initialOperations={proposal} />, { store });

      const addressTiles = screen.getAllByTestId("address-tile");
      expect(addressTiles.length).toBeGreaterThanOrEqual(2);
      expect(addressTiles[0]).toHaveTextContent(multisig.address.pkh);
      expect(addressTiles[1]).toHaveTextContent(signer.address.pkh);
      expect(screen.getByText("Signer")).toBeInTheDocument();
      expect(within(addressTiles[1]).getByText(signer.label)).toBeInTheDocument();
    });
  });
});
