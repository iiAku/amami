import {
  aggregateNativeMultisigSignature,
  injectNativeMultisigProposal,
  mockBlsSecretKeyAccount,
  mockNativeMultisigAccount,
  mockTezOperation,
} from "@amami/core";
import {
  type AmamiStore,
  addTestAccount,
  makeStore,
  multisigsActions,
  useGetSecretKey,
} from "@amami/state";
import { executeParams } from "@amami/test-utils";
import {
  formatPkh,
  mockBlsAddress,
  mockBlsAddressB,
  mockBlsProof,
  mockBlsProofB,
  mockBlsPublicKey,
  mockBlsPublicKeyB,
  mockBlsSecretKey,
  mockBlsSecretKeyB,
  signBlsMessage,
} from "@amami/tezos";
import { Dialog, Portal } from "@amami/components";

import { NativeMultisigProposalModal } from "./NativeMultisigProposalModal";
import {
  act,
  dynamicModalContextMock,
  fireEvent,
  render,
  screen,
  userEvent,
  waitFor,
} from "../../../mocks/testUtils";

vi.mock("@amami/core", async () => ({
  ...(await vi.importActual("@amami/core")),
  aggregateNativeMultisigSignature: vi.fn(),
  injectNativeMultisigProposal: vi.fn(),
}));

vi.mock("@amami/state", async () => ({
  ...(await vi.importActual("@amami/state")),
  useGetSecretKey: vi.fn(),
}));

const watermarkedBytes = "03aabbcc";

let store: AmamiStore;

beforeEach(() => {
  vi.clearAllMocks();
  store = makeStore();
  addTestAccount(
    store,
    mockBlsSecretKeyAccount("BLS One", {
      address: mockBlsAddress(),
      proof: mockBlsProof,
    })
  );
  const account = mockNativeMultisigAccount(0, {
    proof: mockBlsProof,
    publicKey: mockBlsPublicKey,
  });
  addTestAccount(store, account);
  store.dispatch(
    multisigsActions.setNativePendingProposal({
      id: "request-1",
      multisigAddress: account.address.pkh,
      networkName: "mainnet",
      operations: [mockTezOperation(0)],
      estimates: [executeParams({ fee: 1234567 })],
      unsignedBytes: "aabbcc",
      watermarkedBytes,
      branch: "branch",
      counter: 5,
      protocol: "proto",
      createdAt: 1,
      signatureShares: [],
    })
  );
  vi.mocked(useGetSecretKey).mockReturnValue(
    (() => Promise.resolve(mockBlsSecretKey)) as any
  );
});

const renderModal = () =>
  render(
    <Dialog.Root open={true}>
      <Portal>
        <NativeMultisigProposalModal
          account={store.getState().multisigs.items[0] as any}
          proposalId="request-1"
        />
      </Portal>
    </Dialog.Root>,
    { store }
  );

const getProposal = () =>
  store.getState().multisigs.pendingProposals[mockBlsAddress().pkh]?.[0];

describe("<NativeMultisigProposalModal />", () => {
  it("displays the request details and operations", () => {
    renderModal();

    expect(screen.getByText("Native Multisig Request")).toBeInTheDocument();
    expect(screen.getByTestId("native-request-id")).toHaveTextContent("request-1");
    expect(screen.getByTestId("fee")).toHaveTextContent("1.234567");
    expect(screen.getByTestId("batch-operation-list")).toBeInTheDocument();
  });

  it("truncates the addresses to a compact format and keeps the full value in the tooltip", () => {
    renderModal();

    const account = store.getState().multisigs.items[0] as { address: { pkh: string } };
    const headerMultisigAddress = formatPkh(account.address.pkh, 10);
    const participantMultisigAddress = formatPkh(account.address.pkh, 6);

    expect(screen.getAllByText(headerMultisigAddress)).toHaveLength(1);
    expect(screen.getAllByText(participantMultisigAddress)).toHaveLength(1);
    expect(screen.queryByText(account.address.pkh)).not.toBeInTheDocument();
    expect(screen.getAllByTitle(account.address.pkh).length).toBeGreaterThan(0);
    expect(screen.getByText("tz1UZF…MeJ3Vf")).toBeInTheDocument();
    expect(screen.getByTitle("tz1UZFB9kGauB6F5c2gfJo4hVcvrD8MeJ3Vf")).toBeInTheDocument();
  });

  it("hides the signature import controls when every participant is owned", () => {
    addTestAccount(
      store,
      mockBlsSecretKeyAccount("BLS Two", {
        address: mockBlsAddressB(),
        pk: mockBlsPublicKeyB,
        proof: mockBlsProofB,
      })
    );

    renderModal();

    expect(screen.queryByText("Exchange signatures")).not.toBeInTheDocument();
    expect(screen.queryByTestId("import-signature-share")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Add signature share" })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Copy signing request" })
    ).not.toBeInTheDocument();
    expect(screen.getByTestId(`sign-request-${mockBlsAddress().pkh}`)).toBeInTheDocument();
    expect(screen.getByTestId(`sign-request-${mockBlsAddressB().pkh}`)).toBeInTheDocument();
  });

  it("copies a signing request that includes the participants", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    renderModal();

    await act(() => user.click(screen.getByRole("button", { name: "Copy signing request" })));
    await waitFor(() => expect(writeText).toHaveBeenCalled());

    expect(JSON.parse(writeText.mock.calls[0][0])).toEqual(
      expect.objectContaining({
        type: "native-multisig-request",
        version: 1,
        multisigAddress: mockBlsAddress().pkh,
        multisigPublicKey: mockBlsPublicKey,
        networkName: "mainnet",
        participants: [mockBlsAddress().pkh, mockBlsAddressB().pkh],
        watermarkedBytes,
      })
    );
  });

  it("signs locally, imports an external share, aggregates and injects", async () => {
    const user = userEvent.setup();
    const externalShare = await signBlsMessage(mockBlsSecretKeyB, watermarkedBytes);
    vi.mocked(aggregateNativeMultisigSignature).mockResolvedValue(mockBlsProof);
    vi.mocked(injectNativeMultisigProposal).mockResolvedValue("ooHash");
    renderModal();

    expect(
      screen.getByRole("button", { name: "Copy signing request" })
    ).toBeInTheDocument();
    await act(() =>
      user.click(screen.getByTestId(`sign-request-${mockBlsAddress().pkh}`))
    );
    await act(() => user.type(screen.getByTestId("password"), "password"));
    await act(() => user.tab());
    const submit = screen.getByRole("button", { name: "Submit" });
    await waitFor(() => expect(submit).toBeEnabled());
    await act(() => user.click(submit));

    await waitFor(() => expect(getProposal()?.signatureShares).toHaveLength(1));
    expect(getProposal()?.signatureShares[0].participant).toEqual(mockBlsAddress().pkh);
    expect(getProposal()?.signatureShares[0].signature.startsWith("BLsig")).toBe(true);

    fireEvent.change(screen.getByTestId("import-signature-share"), {
      target: {
        value: JSON.stringify({
          participant: mockBlsAddressB().pkh,
          signature: externalShare,
        }),
      },
    });
    await act(() => user.click(screen.getByRole("button", { name: "Add signature share" })));
    await waitFor(() => expect(getProposal()?.signatureShares).toHaveLength(2));

    expect(
      screen.queryByRole("button", { name: "Aggregate signatures" })
    ).not.toBeInTheDocument();

    const submitButton = screen.getByRole("button", { name: "Submit operation" });
    await waitFor(() => expect(submitButton).toBeEnabled());
    await act(() => user.click(submitButton));

    await waitFor(() => expect(aggregateNativeMultisigSignature).toHaveBeenCalled());
    const aggregateCall = vi.mocked(aggregateNativeMultisigSignature).mock.calls[0];
    expect(aggregateCall[1].signatureShares).toHaveLength(2);

    await waitFor(() => expect(injectNativeMultisigProposal).toHaveBeenCalled());
    expect(vi.mocked(injectNativeMultisigProposal).mock.calls[0][2]).toEqual(mockBlsProof);
    await waitFor(() => expect(getProposal()).toBeUndefined());
    await waitFor(() => expect(dynamicModalContextMock.openWith).toHaveBeenCalled());
    expect(dynamicModalContextMock.openWith.mock.calls.at(-1)).toHaveLength(1);
  });
});
