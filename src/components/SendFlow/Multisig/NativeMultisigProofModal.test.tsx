import {
  aggregateNativeMultisigProof,
  mockBlsSecretKeyAccount,
  mockNativeMultisigAccount,
} from "@amami/core";
import {
  type AmamiStore,
  addTestAccount,
  makeStore,
  useGetSecretKey,
} from "@amami/state";
import {
  mockBlsAddress,
  mockBlsAddressB,
  mockBlsAddressC,
  mockBlsProof,
  mockBlsProofB,
  mockBlsProofC,
  mockBlsPublicKey,
  mockBlsPublicKeyB,
  mockBlsPublicKeyC,
  mockBlsSecretKey,
  mockBlsSecretKeyB,
  mockBlsSecretKeyC,
  proveBlsPossession,
} from "@amami/tezos";
import { Dialog, Portal } from "@amami/components";

import { NativeMultisigProofModal } from "./NativeMultisigProofModal";
import {
  act,
  fireEvent,
  render,
  screen,
  userEvent,
  waitFor,
} from "../../../mocks/testUtils";

vi.mock("@amami/state", async () => ({
  ...(await vi.importActual("@amami/state")),
  useGetSecretKey: vi.fn(),
}));

vi.mock("@amami/core", async () => ({
  ...(await vi.importActual("@amami/core")),
  aggregateNativeMultisigProof: vi.fn(),
}));

const getNetworkChainIdMock = vi.hoisted(() => vi.fn());

vi.mock("@amami/tezos", async () => ({
  ...(await vi.importActual("@amami/tezos")),
  getNetworkChainId: getNetworkChainIdMock,
}));

let store: AmamiStore;

beforeEach(() => {
  vi.clearAllMocks();
  getNetworkChainIdMock.mockResolvedValue("NetX");
  store = makeStore();
  addTestAccount(
    store,
    mockBlsSecretKeyAccount("BLS One", {
      address: mockBlsAddress(),
      proof: mockBlsProof,
    })
  );
  vi.mocked(useGetSecretKey).mockReturnValue(
    (() => Promise.resolve(mockBlsSecretKey)) as any
  );
});

const renderModal = (account: ReturnType<typeof mockNativeMultisigAccount>) =>
  render(
    <Dialog.Root open={true}>
      <Portal>
        <NativeMultisigProofModal account={account} />
      </Portal>
    </Dialog.Root>,
    { store }
  );

describe("<NativeMultisigProofModal />", () => {
  it("copies the reveal proof request and a generated fragment", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    const account = mockNativeMultisigAccount(0, { proof: undefined });
    renderModal(account);

    await act(() => user.click(screen.getByTestId("copy-reveal-proof-request")));
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
    expect(JSON.parse(writeText.mock.calls[0][0])).toEqual(
      expect.objectContaining({
        type: "native-multisig-proof-request",
        version: 1,
        multisigAddress: account.address.pkh,
        multisigPublicKey: account.publicKey,
        chainId: "NetX",
        participants: account.signers.map(signer => signer.pkh),
      })
    );

    await act(() =>
      user.click(screen.getByTestId(`generate-proof-${mockBlsAddress().pkh}`))
    );
    await act(() => user.type(screen.getByTestId("password"), "password"));
    await act(() => user.tab());
    const submit = screen.getByRole("button", { name: "Submit" });
    await waitFor(() => expect(submit).toBeEnabled());
    await act(() => user.click(submit));

    const copyButton = await screen.findByTestId(`copy-fragment-${mockBlsAddress().pkh}`);
    await act(() => user.click(copyButton));
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(2));
    expect(writeText.mock.calls[1][0]).toMatch(/^BLsig/);
  });

  it("hides the external proof request controls when every participant is owned", () => {
    addTestAccount(
      store,
      mockBlsSecretKeyAccount("BLS Two", {
        address: mockBlsAddressB(),
        pk: mockBlsPublicKeyB,
        proof: mockBlsProofB,
      })
    );

    renderModal(mockNativeMultisigAccount(0, { proof: undefined }));

    expect(screen.queryByTestId("copy-reveal-proof-request")).not.toBeInTheDocument();
    expect(screen.queryByText("External participants")).not.toBeInTheDocument();
    expect(screen.getByTestId(`generate-proof-${mockBlsAddress().pkh}`)).toBeInTheDocument();
    expect(
      screen.getByTestId(`generate-proof-${mockBlsAddressB().pkh}`)
    ).toBeInTheDocument();
  });

  it("keeps the external proof fragment input editable while typing", async () => {
    const user = userEvent.setup();
    const account = mockNativeMultisigAccount(0, {
      proof: undefined,
      publicKey: mockBlsPublicKeyB,
    });
    renderModal(account);

    const input = screen.getByTestId(`proof-fragment-${mockBlsAddressB().pkh}`);
    await act(() => user.type(input, "BLsigPartial"));
    expect(input).toBeVisible();
    expect(input).toHaveValue("BLsigPartial");
    expect(screen.getByTestId(`proof-fragment-error-${mockBlsAddressB().pkh}`)).toHaveTextContent(
      "Invalid proof"
    );
    expect(screen.queryByText("Ready")).not.toBeInTheDocument();

    await act(() => user.clear(input));
    expect(input).toHaveValue("");
    expect(
      screen.queryByTestId(`proof-fragment-error-${mockBlsAddressB().pkh}`)
    ).not.toBeInTheDocument();

    fireEvent.change(input, { target: { value: mockBlsProofB } });
    expect(input).toHaveValue(mockBlsProofB);
    expect(screen.getByText("Ready")).toBeInTheDocument();
  });

  it("generates owned fragments, imports external ones and saves the aggregate proof", async () => {
    const user = userEvent.setup();
    const account = mockNativeMultisigAccount(0, {
      proof: undefined,
      publicKey: mockBlsPublicKeyB,
    });
    addTestAccount(store, account);
    vi.mocked(aggregateNativeMultisigProof).mockResolvedValue(mockBlsProof);
    renderModal(store.getState().multisigs.items[0] as any);

    await act(() =>
      user.click(screen.getByTestId(`generate-proof-${mockBlsAddress().pkh}`))
    );
    await act(() => user.type(screen.getByTestId("password"), "password"));
    await act(() => user.tab());

    const submit = screen.getByRole("button", { name: "Submit" });
    await waitFor(() => expect(submit).toBeEnabled());
    await act(() => user.click(submit));

    await waitFor(() =>
      expect(screen.getByTestId(`proof-fragment-${mockBlsAddressB().pkh}`)).toBeInTheDocument()
    );

    fireEvent.change(screen.getByTestId(`proof-fragment-${mockBlsAddressB().pkh}`), {
      target: { value: mockBlsProofB },
    });

    const aggregateButton = screen.getByRole("button", { name: "Save reveal proof" });
    await waitFor(() => expect(aggregateButton).toBeEnabled());
    await act(() => user.click(aggregateButton));

    await waitFor(() => expect(aggregateNativeMultisigProof).toHaveBeenCalled());
    const [, proofs, network] = vi.mocked(aggregateNativeMultisigProof).mock.calls[0];
    expect(proofs[1]).toEqual(mockBlsProofB);
    expect(proofs[0].startsWith("BLsig")).toBe(true);
    expect(network.name).toBeTruthy();

    expect(store.getState().multisigs.items[0]).toEqual(
      expect.objectContaining({ proof: mockBlsProof })
    );
  });

  it("requires valid fragments from three participants before saving", async () => {
    const user = userEvent.setup();
    const account = mockNativeMultisigAccount(0, {
      proof: undefined,
      threshold: 3,
      signers: [
        { ...mockBlsAddress(), publicKey: mockBlsPublicKey, proof: mockBlsProof },
        { ...mockBlsAddressB(), publicKey: mockBlsPublicKeyB, proof: mockBlsProofB },
        { ...mockBlsAddressC(), publicKey: mockBlsPublicKeyC, proof: mockBlsProofC },
      ],
    });
    addTestAccount(store, account);
    vi.mocked(aggregateNativeMultisigProof).mockResolvedValue(mockBlsProof);
    const fragmentB = await proveBlsPossession(
      mockBlsSecretKeyB,
      mockBlsPublicKey
    );
    const fragmentC = await proveBlsPossession(
      mockBlsSecretKeyC,
      mockBlsPublicKey
    );
    renderModal(store.getState().multisigs.items[0] as any);

    await act(() =>
      user.click(screen.getByTestId(`generate-proof-${mockBlsAddress().pkh}`))
    );
    await act(() => user.type(screen.getByTestId("password"), "password"));
    await act(() => user.tab());
    const submit = screen.getByRole("button", { name: "Submit" });
    await waitFor(() => expect(submit).toBeEnabled());
    await act(() => user.click(submit));
    await screen.findByTestId(`copy-fragment-${mockBlsAddress().pkh}`);

    const save = screen.getByRole("button", { name: "Save reveal proof" });
    expect(save).toBeDisabled();

    fireEvent.change(
      screen.getByTestId(`proof-fragment-${mockBlsAddressB().pkh}`),
      { target: { value: fragmentB } }
    );
    expect(save).toBeDisabled();

    fireEvent.change(
      screen.getByTestId(`proof-fragment-${mockBlsAddressC().pkh}`),
      { target: { value: fragmentC } }
    );
    await waitFor(() => expect(save).toBeEnabled());
    await act(() => user.click(save));

    await waitFor(() => expect(aggregateNativeMultisigProof).toHaveBeenCalled());
    const [, proofs] = vi.mocked(aggregateNativeMultisigProof).mock.calls[0];
    expect(proofs).toHaveLength(3);
    expect(proofs[0]).toMatch(/^BLsig/);
    expect(proofs[1]).toBe(fragmentB);
    expect(proofs[2]).toBe(fragmentC);
    await waitFor(() =>
      expect(store.getState().multisigs.items[0]).toEqual(
        expect.objectContaining({ proof: mockBlsProof })
      )
    );
  });
});
