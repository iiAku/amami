import {
  type NativeMultisigParticipant,
  mockBlsSecretKeyAccount,
  mockNativeMultisigAccount,
} from "@amami/core";
import {
  type AmamiStore,
  addTestAccount,
  makeStore,
  mockToast,
} from "@amami/state";
import {
  aggregateBlsPublicKeys,
  mockBlsAddress,
  mockBlsAddressB,
  mockBlsAddressC,
  mockBlsProof,
  mockBlsProofB,
  mockBlsProofC,
  mockBlsPublicKey,
  mockBlsPublicKeyB,
  mockBlsPublicKeyC,
  truncateMiddle,
} from "@amami/tezos";
import { Dialog, Portal } from "@amami/components";

import { ChooseMultisigType } from "./ChooseMultisigType";
import { NativeMultisigReviewFormPage } from "./NativeMultisigReviewFormPage";
import { SelectApproversFormPage } from "./SelectApproversFormPage";
import {
  act,
  dynamicModalContextMock,
  fireEvent,
  render,
  screen,
  userEvent,
  waitFor,
} from "../../../mocks/testUtils";

vi.mock("@amami/tezos", async () => ({
  ...(await vi.importActual("@amami/tezos")),
  aggregateBlsPublicKeys: vi.fn(),
}));

const nativeForm = (
  props?: Partial<Parameters<typeof SelectApproversFormPage>[0]>
) => (
  <Dialog.Root open={true}>
    <Portal>
      <SelectApproversFormPage
        form={{ name: "Native Multisig" } as any}
        goBack={vi.fn()}
        kind="native"
        {...props}
      />
    </Portal>
  </Dialog.Root>
);

const reviewPage = () => (
  <Dialog.Root open={true}>
    <Portal>
      <NativeMultisigReviewFormPage
        aggregated={{ address: mockBlsAddress(), publicKey: mockBlsPublicKey }}
        goBack={vi.fn()}
        name="Native Multisig"
        signers={[
          {
            ...mockBlsAddress(),
            publicKey: mockBlsPublicKey,
            proof: mockBlsProof,
          },
          {
            ...mockBlsAddressB(),
            publicKey: mockBlsPublicKeyB,
            proof: mockBlsProofB,
          },
        ]}
      />
    </Portal>
  </Dialog.Root>
);

let store: AmamiStore;

beforeEach(() => {
  vi.clearAllMocks();
  store = makeStore();
  addTestAccount(
    store,
    mockBlsSecretKeyAccount("BLS One", {
      address: mockBlsAddress(),
      pk: mockBlsPublicKey,
      proof: mockBlsProof,
    })
  );
  addTestAccount(
    store,
    mockBlsSecretKeyAccount("BLS Two", {
      address: mockBlsAddressB(),
      pk: mockBlsPublicKeyB,
      proof: mockBlsProofB,
    })
  );
});

describe("native multisig creation", () => {
  it("offers contract and native multisig options", async () => {
    const user = userEvent.setup();
    render(<ChooseMultisigType />, { store });

    expect(screen.getByText("Contract Multisig")).toBeInTheDocument();
    expect(screen.getByText("Native tz4 Multisig (BLS)")).toBeInTheDocument();
    await act(() => user.click(screen.getByTestId("native-multisig-option")));

    expect(dynamicModalContextMock.openWith).toHaveBeenCalledWith(
      expect.objectContaining({
        props: expect.objectContaining({ kind: "native" }),
      })
    );
  });

  it("starts with two signers, no editable threshold and no fee payer", () => {
    render(nativeForm(), { store });

    expect(screen.getAllByLabelText(/approver/)).toHaveLength(2);
    expect(screen.queryByTestId("threshold-input")).not.toBeInTheDocument();
    expect(screen.getByTestId("native-threshold")).toHaveTextContent("2 out of 2");
    expect(screen.queryByTestId("remove-signer-0")).not.toBeInTheDocument();
  });

  it("aggregates the owned participants' keys and opens the review page", async () => {
    const user = userEvent.setup();
    vi.mocked(aggregateBlsPublicKeys).mockResolvedValue({
      address: mockBlsAddress(),
      publicKey: mockBlsPublicKey,
    });
    render(nativeForm(), { store });

    await act(() =>
      user.type(screen.getByLabelText("Select 1st approver"), mockBlsAddress().pkh)
    );
    await act(() =>
      user.type(screen.getByLabelText("2nd approver"), mockBlsAddressB().pkh)
    );

    const review = screen.getByText("Review");
    await waitFor(() => expect(review).toBeEnabled());
    await act(() => user.click(review));

    await waitFor(() => expect(aggregateBlsPublicKeys).toHaveBeenCalled());
    const participants = vi.mocked(aggregateBlsPublicKeys).mock.calls[0][0];
    expect(participants).toEqual<NativeMultisigParticipant[]>([
      { ...mockBlsAddress(), publicKey: mockBlsPublicKey, proof: mockBlsProof },
      { ...mockBlsAddressB(), publicKey: mockBlsPublicKeyB, proof: mockBlsProofB },
    ]);

    const opened = dynamicModalContextMock.openWith.mock.calls.at(-1)![0];
    expect(opened.type).toBe(NativeMultisigReviewFormPage);
    expect(opened.props.aggregated).toEqual({
      address: mockBlsAddress(),
      publicKey: mockBlsPublicKey,
    });
  });

  it("collects all three approvers for a 3-of-3 native multisig", async () => {
    const user = userEvent.setup();
    addTestAccount(
      store,
      mockBlsSecretKeyAccount("BLS Three", {
        address: mockBlsAddressC(),
        pk: mockBlsPublicKeyC,
        proof: mockBlsProofC,
      })
    );
    vi.mocked(aggregateBlsPublicKeys).mockResolvedValue({
      address: mockBlsAddress(),
      publicKey: mockBlsPublicKey,
    });
    render(nativeForm(), { store });

    await act(() =>
      user.type(screen.getByLabelText("Select 1st approver"), mockBlsAddress().pkh)
    );
    await act(() =>
      user.type(screen.getByLabelText("2nd approver"), mockBlsAddressB().pkh)
    );
    await act(() => user.click(screen.getByRole("button", { name: "+ Add Approver" })));
    await act(() =>
      user.type(screen.getByLabelText("3rd approver"), mockBlsAddressC().pkh)
    );

    expect(screen.getByTestId("native-threshold")).toHaveTextContent("3 out of 3");
    const review = screen.getByText("Review");
    await waitFor(() => expect(review).toBeEnabled());
    await act(() => user.click(review));

    await waitFor(() => expect(aggregateBlsPublicKeys).toHaveBeenCalled());
    expect(
      vi.mocked(aggregateBlsPublicKeys).mock.calls[0][0]
    ).toEqual<NativeMultisigParticipant[]>([
      { ...mockBlsAddress(), publicKey: mockBlsPublicKey, proof: mockBlsProof },
      { ...mockBlsAddressB(), publicKey: mockBlsPublicKeyB, proof: mockBlsProofB },
      { ...mockBlsAddressC(), publicKey: mockBlsPublicKeyC, proof: mockBlsProofC },
    ]);
    const opened = dynamicModalContextMock.openWith.mock.calls.at(-1)![0];
    expect(opened.props.signers).toHaveLength(3);
  });

  it("rejects creating a duplicate native multisig before opening the review", async () => {
    const user = userEvent.setup();
    addTestAccount(store, mockNativeMultisigAccount(0));
    vi.mocked(aggregateBlsPublicKeys).mockResolvedValue({
      address: mockBlsAddress(),
      publicKey: mockBlsPublicKey,
    });
    render(nativeForm(), { store });

    await act(() =>
      user.type(screen.getByLabelText("Select 1st approver"), mockBlsAddress().pkh)
    );
    await act(() =>
      user.type(screen.getByLabelText("2nd approver"), mockBlsAddressB().pkh)
    );

    const review = screen.getByText("Review");
    await waitFor(() => expect(review).toBeEnabled());
    await act(() => user.click(review));

    await waitFor(() =>
      expect(mockToast).toHaveBeenCalledWith(
        expect.objectContaining({
          description: "A multisig account with this address already exists.",
          status: "error",
        })
      )
    );
    expect(dynamicModalContextMock.openWith).not.toHaveBeenCalled();
    expect(store.getState().multisigs.items).toHaveLength(1);
  });

  it("asks for a package when a participant is not owned", async () => {
    const user = userEvent.setup();
    const externalStore = makeStore();
    addTestAccount(
      externalStore,
      mockBlsSecretKeyAccount("BLS One", {
        address: mockBlsAddress(),
        pk: mockBlsPublicKey,
        proof: mockBlsProof,
      })
    );
    vi.mocked(aggregateBlsPublicKeys).mockResolvedValue({
      address: mockBlsAddress(),
      publicKey: mockBlsPublicKey,
    });
    render(nativeForm(), { store: externalStore });

    await act(() =>
      user.type(screen.getByLabelText("Select 1st approver"), mockBlsAddress().pkh)
    );
    await act(() =>
      user.type(screen.getByLabelText("2nd approver"), mockBlsAddressB().pkh)
    );

    await screen.findByTestId("signer-public-key-1");
    const review = screen.getByText("Review");
    await waitFor(() => expect(review).toBeEnabled());
    await act(() => user.click(review));

    expect(await screen.findByTestId("signer-1-public-key-error")).toHaveTextContent(
      "Public key is required for external participants"
    );
    expect(screen.getByTestId("signer-1-proof-error")).toHaveTextContent(
      "Proof of possession is required for external participants"
    );
    expect(aggregateBlsPublicKeys).not.toHaveBeenCalled();

    fireEvent.change(screen.getByTestId("signer-public-key-1"), {
      target: { value: mockBlsPublicKeyB },
    });
    fireEvent.change(screen.getByTestId("signer-proof-1"), {
      target: { value: mockBlsProof },
    });
    await waitFor(() => expect(review).toBeEnabled());
    await act(() => user.click(review));

    expect(
      await screen.findByTestId("signer-1-proof-error")
    ).toHaveTextContent("Proof of possession is not valid for this participant");
    expect(aggregateBlsPublicKeys).not.toHaveBeenCalled();

    fireEvent.change(screen.getByTestId("signer-proof-1"), {
      target: { value: mockBlsProofB },
    });
    await waitFor(() => expect(review).toBeEnabled());
    await act(() => user.click(review));

    await waitFor(() => expect(aggregateBlsPublicKeys).toHaveBeenCalled());
    expect(vi.mocked(aggregateBlsPublicKeys).mock.calls[0][0][1]).toEqual({
      type: "implicit",
      pkh: mockBlsAddressB().pkh,
      publicKey: mockBlsPublicKeyB,
      proof: mockBlsProofB,
    });
  });

  it("creates the native multisig account from the review page", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    render(reviewPage(), { store });

    expect(screen.getByText("Native Multisig")).toBeInTheDocument();
    const publicKeyRow = screen.getByTestId("multisig-public-key");
    expect(publicKeyRow).toHaveTextContent(truncateMiddle(mockBlsPublicKey, 36));
    expect(publicKeyRow).not.toHaveTextContent(mockBlsPublicKey);
    expect(screen.getByTitle(mockBlsPublicKey)).toBeInTheDocument();
    expect(screen.getByTestId("threshold")).toHaveTextContent("2 out of 2");

    await act(() => user.click(screen.getByRole("button", { name: "Copy public key" })));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(mockBlsPublicKey));

    await act(() =>
      user.click(screen.getByRole("button", { name: "Create Native Multisig" }))
    );

    await waitFor(() => {
      expect(store.getState().multisigs.items).toEqual([
        expect.objectContaining({
          kind: "native",
          scheme: "n-of-n",
          label: "Native Multisig",
          address: mockBlsAddress(),
          threshold: 2,
          publicKey: mockBlsPublicKey,
        }),
      ]);
    });
    expect(store.getState().multisigs.items[0].signers).toHaveLength(2);
  });

  it("creates a three-participant native multisig account", async () => {
    const user = userEvent.setup();
    render(
      <Dialog.Root open={true}>
        <Portal>
          <NativeMultisigReviewFormPage
            aggregated={{ address: mockBlsAddress(), publicKey: mockBlsPublicKey }}
            goBack={vi.fn()}
            name="Native Multisig"
            signers={[
              {
                ...mockBlsAddress(),
                publicKey: mockBlsPublicKey,
                proof: mockBlsProof,
              },
              {
                ...mockBlsAddressB(),
                publicKey: mockBlsPublicKeyB,
                proof: mockBlsProofB,
              },
              {
                ...mockBlsAddressC(),
                publicKey: mockBlsPublicKeyC,
                proof: mockBlsProofC,
              },
            ]}
          />
        </Portal>
      </Dialog.Root>,
      { store }
    );

    expect(screen.getByTestId("threshold")).toHaveTextContent("3 out of 3");
    await act(() =>
      user.click(screen.getByRole("button", { name: "Create Native Multisig" }))
    );

    await waitFor(() => expect(store.getState().multisigs.items).toHaveLength(1));
    expect(store.getState().multisigs.items[0].threshold).toBe(3);
    expect(store.getState().multisigs.items[0].signers).toHaveLength(3);
  });

  it("shows an error instead of throwing when the native multisig already exists", async () => {
    const user = userEvent.setup();
    addTestAccount(store, mockNativeMultisigAccount(0));
    render(reviewPage(), { store });

    await act(() =>
      user.click(screen.getByRole("button", { name: "Create Native Multisig" }))
    );

    await waitFor(() =>
      expect(mockToast).toHaveBeenCalledWith(
        expect.objectContaining({
          description: "A multisig account with this address already exists.",
          status: "error",
        })
      )
    );
    expect(store.getState().multisigs.items).toHaveLength(1);
    expect(screen.getByTestId("contract-name")).toBeInTheDocument();
  });
});
