import {
  type NativeMultisigPendingOperation,
  mockNativeMultisigAccount,
  mockTezOperation,
} from "@amami/core";
import {
  type AmamiStore,
  makeStore,
  mockToast,
  multisigsActions,
} from "@amami/state";
import { executeParams } from "@amami/test-utils";
import { MAINNET } from "@amami/tezos";

import {
  act,
  render,
  screen,
  userEvent,
  waitFor,
  within,
} from "../../../../mocks/testUtils";

import { NativeMultisigPendingOperations } from "./NativeMultisigPendingOperations";

const account = mockNativeMultisigAccount(0);

const makeProposal = (
  id = "request-1",
  overrides: Partial<NativeMultisigPendingOperation> = {}
): NativeMultisigPendingOperation => ({
  id,
  multisigAddress: account.address.pkh,
  networkName: MAINNET.name,
  chainId: "NetX",
  operations: [mockTezOperation(0)],
  estimates: [executeParams({ fee: 1420 })],
  unsignedBytes: "aabbcc",
  watermarkedBytes: "03aabbcc",
  branch: "branch",
  counter: 5,
  protocol: "proto",
  createdAt: 1,
  expiresAt: 1893456000000,
  signatureShares: [],
  wizardStage: "collect-signatures",
  ...overrides,
});

let store: AmamiStore;

beforeEach(() => {
  store = makeStore();
});

describe("<NativeMultisigPendingOperations />", () => {
  it("cancels a pending request next to Continue request after confirmation", async () => {
    const user = userEvent.setup();
    const proposal = makeProposal();
    store.dispatch(multisigsActions.setNativePendingProposal(proposal));

    render(<NativeMultisigPendingOperations account={account} />, { store });

    expect(
      screen.getByTestId("continue-native-request-request-1")
    ).toBeInTheDocument();
    const cancel = screen.getByTestId("cancel-native-request-request-1");
    expect(cancel).toHaveTextContent("Cancel request");

    await act(() => user.click(cancel));
    const firstDialog = await screen.findByRole("dialog");
    expect(within(firstDialog).getByTestId("description")).toHaveTextContent(
      "This will discard the signing request and any collected signatures. You can create a new request afterwards."
    );
    await act(() => user.click(within(firstDialog).getByRole("button", { name: "Cancel" })));
    expect(
      store.getState().multisigs.pendingProposals[account.address.pkh]
    ).toHaveLength(1);

    await act(() => user.click(cancel));
    const confirmDialog = await screen.findByRole("dialog");
    await act(() =>
      user.click(within(confirmDialog).getByRole("button", { name: "Cancel request" }))
    );

    await waitFor(() =>
      expect(
        store.getState().multisigs.pendingProposals[account.address.pkh]
      ).toBeUndefined()
    );
    expect(mockToast).toHaveBeenCalledWith({
      description: "Signing request cancelled. You can create a new one when ready.",
      status: "success",
    });
    expect(
      screen.queryByTestId("native-multisig-pending-request-1")
    ).not.toBeInTheDocument();
  });

  it("keeps other pending requests when one is cancelled", async () => {
    const user = userEvent.setup();
    store.dispatch(
      multisigsActions.setNativePendingProposal(makeProposal("request-1", { createdAt: 1 }))
    );
    store.dispatch(
      multisigsActions.setNativePendingProposal(makeProposal("request-2", { createdAt: 2 }))
    );

    render(<NativeMultisigPendingOperations account={account} />, { store });

    await act(() => user.click(screen.getByTestId("cancel-native-request-request-1")));
    const dialog = await screen.findByRole("dialog");
    await act(() =>
      user.click(within(dialog).getByRole("button", { name: "Cancel request" }))
    );

    await waitFor(() =>
      expect(
        store.getState().multisigs.pendingProposals[account.address.pkh]?.map(
          proposal => proposal.id
        )
      ).toEqual(["request-2"])
    );
    expect(screen.getByTestId("native-multisig-pending-request-2")).toBeInTheDocument();
  });
});
