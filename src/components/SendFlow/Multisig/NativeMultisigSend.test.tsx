import {
  type EstimatedAccountOperations,
  createNativeMultisigProposal,
  makeAccountOperations,
  mockNativeMultisigAccount,
  mockTezOperation,
} from "@amami/core";
import { makeStore } from "@amami/state";
import { executeParams } from "@amami/test-utils";
import { MAINNET, mockBlsProof } from "@amami/tezos";
import { Dialog, Portal } from "@amami/components";

import { SignPage } from "../Tez/SignPage";
import { NativeMultisigRequestWizardModal } from "./Wizard/NativeMultisigRequestWizardModal";
import {
  act,
  dynamicModalContextMock,
  render,
  screen,
  userEvent,
  waitFor,
} from "../../../mocks/testUtils";

vi.mock("@amami/core", async () => ({
  ...(await vi.importActual("@amami/core")),
  createNativeMultisigProposal: vi.fn(),
}));

const account = mockNativeMultisigAccount(0, { proof: mockBlsProof });
const nativeOperations = makeAccountOperations(account, undefined, [
  mockTezOperation(0),
]) as EstimatedAccountOperations;

const props = {
  operations: {
    ...nativeOperations,
    estimates: [executeParams({ fee: 123 })],
    network: MAINNET,
    chainId: "NetX",
  },
  mode: "single" as const,
  data: undefined,
};

const fixture = () => (
  <Dialog.Root open={true}>
    <Portal>
      <SignPage {...props} />
    </Portal>
  </Dialog.Root>
);

describe("native multisig send flow", () => {
  it("reuses the send SignPage and creates a local signing request", async () => {
    const user = userEvent.setup();
    const store = makeStore();
    const proposal = {
      id: "req-1",
      multisigAddress: account.address.pkh,
      networkName: MAINNET.name,
      operations: nativeOperations.operations,
      estimates: props.operations.estimates,
      unsignedBytes: "aabb",
      watermarkedBytes: "03aabb",
      branch: "branch",
      counter: 1,
      protocol: "proto",
      chainId: "NetX",
      createdAt: 1,
      expiresAt: 1893456000000,
      signatureShares: [],
      wizardStage: "share-request" as const,
    };
    vi.mocked(createNativeMultisigProposal).mockResolvedValue(proposal);
    render(fixture(), { store });

    expect(screen.getByTestId("sign-page-header")).toHaveTextContent(
      "Review Transaction Request"
    );
    expect(screen.queryByTestId("password")).not.toBeInTheDocument();

    const button = screen.getByRole("button", { name: "Create signing request" });
    await act(() => user.click(button));

    await waitFor(() => expect(createNativeMultisigProposal).toHaveBeenCalled());
    expect(vi.mocked(createNativeMultisigProposal).mock.calls[0][0]).toEqual(
      expect.objectContaining({ type: "native_multisig", sender: account })
    );
    expect(store.getState().multisigs.pendingProposals[account.address.pkh]).toEqual([
      proposal,
    ]);

    const opened = dynamicModalContextMock.openWith.mock.calls.at(-1)![0];
    expect(opened.type).toBe(NativeMultisigRequestWizardModal);
    expect(opened.props).toEqual(
      expect.objectContaining({ role: "coordinator", account, proposalId: proposal.id })
    );
    expect(dynamicModalContextMock.openWith.mock.calls.at(-1)![1]).toEqual({
      size: "lg",
    });
  });
});
