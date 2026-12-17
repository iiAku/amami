import {
  type NativeMultisigPendingOperation,
  type NativeMultisigSigningRequest,
  createNativeMultisigInvite,
  createNativeMultisigReady,
  createNativeMultisigSignatureShare,
  mockBlsSecretKeyAccount,
  mockNativeMultisigAccount,
  mockTezOperation,
  parseNativeMultisigSignatureShare,
} from "@amami/core";
import {
  type AmamiStore,
  addTestAccount,
  makeStore,
  mockToast,
  multisigsActions,
  useGetSecretKey,
} from "@amami/state";
import { executeParams } from "@amami/test-utils";
import {
  MAINNET,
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
  signBlsMessage,
} from "@amami/tezos";
import { Dialog, Portal } from "@amami/components";
import { LocalForger } from "@taquito/local-forging";
import { OpKind, type OperationContents } from "@taquito/rpc";

import { NativeMultisigRequestWizardModal } from "./NativeMultisigRequestWizardModal";
import {
  act,
  dynamicModalContextMock,
  fireEvent,
  render,
  screen,
  userEvent,
  waitFor,
  within,
} from "../../../../mocks/testUtils";

const unsignedBytes =
  "95564d877fe9b5d1f90ad501799e63d25ed0f676381b7b4678f404c9e1d8bd9a6c03fe00d873adea310ab7e9642fd5ab769489614c378c0b01e80700904e000357d97af08311b65903651cadbcba5cb363a9356300";

const aggregateSignatureMock = vi.hoisted(() => vi.fn());
const injectProposalMock = vi.hoisted(() => vi.fn());
const createProposalMock = vi.hoisted(() => vi.fn());
const estimateMock = vi.hoisted(() => vi.fn());
const getNetworkChainIdMock = vi.hoisted(() => vi.fn());
const aggregateBlsPublicKeysMock = vi.hoisted(() => vi.fn());

vi.mock("@amami/core", async () => ({
  ...(await vi.importActual("@amami/core")),
  aggregateNativeMultisigSignature: aggregateSignatureMock,
  injectNativeMultisigProposal: injectProposalMock,
  createNativeMultisigProposal: createProposalMock,
  estimate: estimateMock,
}));

vi.mock("@amami/tezos", async () => ({
  ...(await vi.importActual("@amami/tezos")),
  aggregateBlsPublicKeys: aggregateBlsPublicKeysMock,
  getNetworkChainId: getNetworkChainIdMock,
}));

vi.mock("@amami/state", async () => ({
  ...(await vi.importActual("@amami/state")),
  useGetSecretKey: vi.fn(),
}));

vi.mock("../../SuccessStep", () => ({
  SuccessStep: () => <div data-testid="success-step" />,
}));

const accountA = mockBlsSecretKeyAccount("BLS One", {
  address: mockBlsAddress(),
  pk: mockBlsPublicKey,
  proof: mockBlsProof,
});
const accountB = mockBlsSecretKeyAccount("BLS Two", {
  address: mockBlsAddressB(),
  pk: mockBlsPublicKeyB,
  proof: mockBlsProofB,
});
const nativeSigners = [
  { ...mockBlsAddress(), publicKey: mockBlsPublicKey, proof: mockBlsProof, label: "One" },
  { ...mockBlsAddressB(), publicKey: mockBlsPublicKeyB, proof: mockBlsProofB, label: "Two" },
  { ...mockBlsAddressC(), publicKey: mockBlsPublicKeyC, proof: mockBlsProofC, label: "Three" },
];
const coordinatorAccount = mockNativeMultisigAccount(0, {
  proof: mockBlsProof,
  threshold: 3,
  signers: nativeSigners,
  label: "Team Multisig",
});
const watermarkedBytes = "03aabbcc";
const requestBranch = "BLr3xAWdfd7BEnhUXU7vzcTBMy52upMWLiLDvwd8VdHyzKnmho4";

const makeProposal = (
  overrides: Partial<NativeMultisigPendingOperation> = {}
): NativeMultisigPendingOperation => ({
  id: "request-1",
  multisigAddress: coordinatorAccount.address.pkh,
  networkName: MAINNET.name,
  chainId: "NetX",
  operations: [mockTezOperation(0)],
  estimates: [executeParams({ fee: 1420 })],
  unsignedBytes: "aabbcc",
  watermarkedBytes,
  branch: "branch",
  counter: 5,
  protocol: "proto",
  createdAt: 1,
  expiresAt: 1893456000000,
  signatureShares: [],
  wizardStage: "share-request",
  ...overrides,
});

const makeParticipantRequest = (
  ready?: NativeMultisigSigningRequest["ready"],
  overrides: Partial<NativeMultisigSigningRequest> = {}
): NativeMultisigSigningRequest => ({
  type: "native-multisig-request",
  version: 1,
  requestId: "request-1",
  multisigAddress: mockBlsAddress().pkh,
  multisigPublicKey: mockBlsPublicKey,
  participants: [mockBlsAddress().pkh, mockBlsAddressB().pkh],
  operations: [mockTezOperation(0)],
  estimates: [executeParams({ fee: 1420 })],
  unsignedBytes,
  watermarkedBytes: `03${unsignedBytes}`,
  branch: "BLr3xAWdfd7BEnhUXU7vzcTBMy52upMWLiLDvwd8VdHyzKnmho4",
  counter: 1,
  protocol: "Proto",
  networkName: MAINNET.name,
  chainId: "NetX",
  createdAt: 1,
  expiresAt: 1893456000000,
  ...(ready ? { ready } : {}),
  ...overrides,
});

const writeText = vi.fn().mockResolvedValue(undefined);
const readText = vi.fn().mockResolvedValue("");
const mockClipboard = () =>
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText, readText },
  });

let store: AmamiStore;

const renderCoordinator = (account = coordinatorAccount, proposalId = "request-1") =>
  render(
    <Dialog.Root open={true}>
      <Portal>
        <NativeMultisigRequestWizardModal
          account={account}
          proposalId={proposalId}
          role="coordinator"
        />
      </Portal>
    </Dialog.Root>,
    { store }
  );

const renderParticipant = (preferredPkh?: string) =>
  render(
    <Dialog.Root open={true}>
      <Portal>
        <NativeMultisigRequestWizardModal preferredPkh={preferredPkh} role="participant" />
      </Portal>
    </Dialog.Root>,
    { store }
  );

const pasteJson = (testId: string, value: unknown) => {
  fireEvent.change(screen.getByTestId(testId), {
    target: { value: JSON.stringify(value) },
  });
};

const submitPassword = async (user: ReturnType<typeof userEvent.setup>) => {
  await act(() => user.type(screen.getByTestId("password"), "password"));
  await act(() => user.tab());
  const submit = screen.getByRole("button", { name: "Submit" });
  await waitFor(() => expect(submit).toBeEnabled());
  await act(() => user.click(submit));
};

beforeEach(() => {
  vi.clearAllMocks();
  store = makeStore();
  mockClipboard();
  getNetworkChainIdMock.mockResolvedValue("NetX");
  aggregateBlsPublicKeysMock.mockResolvedValue({
    address: mockBlsAddress(),
    publicKey: mockBlsPublicKey,
  });
  aggregateSignatureMock.mockResolvedValue(mockBlsProof);
  injectProposalMock.mockResolvedValue("ooHash");
  vi.mocked(useGetSecretKey).mockReturnValue(((account: {
    address: { pkh: string };
  }) => {
    if (account.address.pkh === mockBlsAddressB().pkh) {
      return Promise.resolve(mockBlsSecretKeyB);
    }
    if (account.address.pkh === mockBlsAddressC().pkh) {
      return Promise.resolve(mockBlsSecretKeyC);
    }
    return Promise.resolve(mockBlsSecretKey);
  }) as any);
});

describe("<NativeMultisigRequestWizardModal /> coordinator", () => {
  it("shares the request, signs local participants with one password and completes external shares", async () => {
    const user = userEvent.setup();
    mockClipboard();
    addTestAccount(store, accountA);
    addTestAccount(store, accountB);
    addTestAccount(store, coordinatorAccount);
    store.dispatch(multisigsActions.setNativePendingProposal(makeProposal()));

    renderCoordinator(coordinatorAccount);
    expect(await screen.findByTestId("native-multisig-request-wizard")).toBeInTheDocument();
    expect(screen.getByTestId("wizard-role-badge")).toHaveTextContent("Coordinator");
    expect(screen.getByTestId("wizard-step-0")).toHaveTextContent("✓");
    expect(screen.queryByTestId("back-button")).not.toBeInTheDocument();
    expect(screen.getByTestId("wizard-top-section")).toHaveTextContent(
      "Send this JSON to every participant. Each participant returns a signature share JSON."
    );
    expect(screen.getByTestId("wizard-scroll-body")).not.toHaveTextContent(
      "Each participant returns a signature share JSON."
    );

    const requestValue = screen.getByTestId("native-request-json-value");
    const requestText = (requestValue as HTMLTextAreaElement).value;
    expect(requestText).toContain('"type": "native-multisig-request"');
    expect(requestText).toContain('"requestId": "request-1"');
    expect(requestText).toContain('"type": "native-multisig-ready"');
    await act(() => user.click(screen.getByTestId("native-request-json-copy")));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(requestText));

    expect(screen.getByTestId(`share-sign-local-${mockBlsAddress().pkh}`)).toBeInTheDocument();
    expect(screen.getByTestId(`share-sign-local-${mockBlsAddressB().pkh}`)).toBeInTheDocument();
    expect(
      screen.queryByTestId(`share-sign-local-${mockBlsAddressC().pkh}`)
    ).not.toBeInTheDocument();
    expect(
      screen.getByTestId(`request-participant-row-${mockBlsAddressC().pkh}`)
    ).toHaveTextContent("Awaiting signature");

    await act(() => user.click(screen.getByTestId("continue-to-signatures-button")));
    expect(
      await screen.findByTestId("native-request-signature-count")
    ).toHaveTextContent("0 of 3 signatures");
    expect(screen.getByTestId("back-button")).toBeInTheDocument();
    expect(
      (await screen.findByTestId(`select-local-signer-${mockBlsAddress().pkh}`)) as HTMLInputElement
    ).toBeChecked();
    expect(
      screen.getByTestId(`select-local-signer-${mockBlsAddressB().pkh}`) as HTMLInputElement
    ).toBeChecked();

    await act(() => user.click(screen.getByTestId("sign-selected-participants-button")));
    await submitPassword(user);
    await waitFor(() =>
      expect(
        store.getState().multisigs.pendingProposals[coordinatorAccount.address.pkh]?.[0]
          .signatureShares
      ).toHaveLength(2)
    );
    const afterLocal = store.getState().multisigs.pendingProposals[
      coordinatorAccount.address.pkh
    ]?.[0];
    expect(afterLocal?.signatureShares.map(share => share.participant)).toEqual(
      expect.arrayContaining([mockBlsAddress().pkh, mockBlsAddressB().pkh])
    );
    expect(
      screen.getByTestId("native-request-signature-count")
    ).toHaveTextContent("2 of 3 signatures");
    expect(screen.getByTestId("submit-native-request-button")).toBeDisabled();

    await act(() => user.click(screen.getByTestId("back-button")));
    expect(await screen.findByTestId("native-request-json-value")).toBeInTheDocument();
    expect(screen.queryByTestId("back-button")).not.toBeInTheDocument();
    expect(
      store.getState().multisigs.pendingProposals[coordinatorAccount.address.pkh]?.[0]
    ).toEqual(
      expect.objectContaining({
        wizardStage: "share-request",
        signatureShares: expect.arrayContaining([
          expect.objectContaining({ participant: mockBlsAddress().pkh }),
          expect.objectContaining({ participant: mockBlsAddressB().pkh }),
        ]),
      })
    );
    await act(() => user.click(screen.getByTestId("continue-to-signatures-button")));
    expect(
      await screen.findByTestId("native-request-signature-count")
    ).toHaveTextContent("2 of 3 signatures");

    const wrongRequestShare = createNativeMultisigSignatureShare(
      "request-2",
      mockBlsAddressC().pkh,
      mockBlsProofC
    );
    pasteJson("signature-share-json", wrongRequestShare);
    await act(() => user.click(screen.getByTestId("add-signature-share-button")));
    expect(await screen.findByTestId("signature-share-json-error")).toHaveTextContent(
      "The signature share belongs to another signing request"
    );

    const signatureC = await signBlsMessage(mockBlsSecretKeyC, watermarkedBytes);
    const shareC = createNativeMultisigSignatureShare(
      "request-1",
      mockBlsAddressC().pkh,
      signatureC
    );
    pasteJson("signature-share-json", shareC);
    await act(() => user.click(screen.getByTestId("add-signature-share-button")));
    await waitFor(() =>
      expect(
        store.getState().multisigs.pendingProposals[coordinatorAccount.address.pkh]?.[0]
          .signatureShares
      ).toHaveLength(3)
    );
    expect(
      screen.getByTestId("native-request-signature-count")
    ).toHaveTextContent("3 of 3 signatures");
    const submit = screen.getByTestId("submit-native-request-button");
    await waitFor(() => expect(submit).toBeEnabled());
    await act(() => user.click(submit));

    await waitFor(() => expect(aggregateSignatureMock).toHaveBeenCalled());
    expect(aggregateSignatureMock.mock.calls[0][1].signatureShares).toHaveLength(3);
    await waitFor(() => expect(injectProposalMock).toHaveBeenCalled());
    await waitFor(() =>
      expect(
        store.getState().multisigs.pendingProposals[coordinatorAccount.address.pkh]
      ).toBeUndefined()
    );
    await waitFor(() => expect(dynamicModalContextMock.openWith).toHaveBeenCalled());
  });

  it("starts local signing from the share step with the chosen participant", async () => {
    const user = userEvent.setup();
    addTestAccount(store, accountA);
    addTestAccount(store, accountB);
    addTestAccount(store, coordinatorAccount);
    store.dispatch(multisigsActions.setNativePendingProposal(makeProposal()));
    renderCoordinator(coordinatorAccount);

    const signA = await screen.findByTestId(`share-sign-local-${mockBlsAddress().pkh}`);
    await act(() => user.click(signA));
    expect(
      await screen.findByTestId("native-request-signature-count")
    ).toBeInTheDocument();
    expect(
      screen.getByTestId(`select-local-signer-${mockBlsAddress().pkh}`) as HTMLInputElement
    ).toBeChecked();
    expect(
      screen.getByTestId(`select-local-signer-${mockBlsAddressB().pkh}`) as HTMLInputElement
    ).not.toBeChecked();
  });

  it("regenerates an expired request with a new ID and cleared signatures", async () => {
    const user = userEvent.setup();
    addTestAccount(store, coordinatorAccount);
    const expired = makeProposal({
      wizardStage: "collect-signatures",
      expiresAt: 1,
      signatureShares: [
        { requestId: "request-1", participant: mockBlsAddress().pkh, signature: mockBlsProof },
      ],
    });
    store.dispatch(multisigsActions.setNativePendingProposal(expired));
    estimateMock.mockResolvedValue({
      type: "native_multisig",
      operations: expired.operations,
      estimates: expired.estimates,
      network: MAINNET,
      chainId: "NetX",
      sender: coordinatorAccount,
    });
    createProposalMock.mockResolvedValue(
      makeProposal({
        id: "request-2",
        signatureShares: [],
        expiresAt: 1893456000000,
      })
    );
    renderCoordinator(coordinatorAccount);

    expect(await screen.findByTestId("native-request-expired")).toBeInTheDocument();
    expect(screen.getByTestId("submit-native-request-button")).toBeDisabled();
    await act(() => user.click(screen.getByTestId("regenerate-request-button")));
    await waitFor(() => expect(createProposalMock).toHaveBeenCalled());
    await waitFor(() =>
      expect(
        store.getState().multisigs.pendingProposals[coordinatorAccount.address.pkh]?.[0].id
      ).toBe("request-2")
    );
    const nextProposal = store.getState().multisigs.pendingProposals[
      coordinatorAccount.address.pkh
    ]?.[0];
    expect(nextProposal?.signatureShares).toEqual([]);
    expect(
      (await screen.findByTestId("native-request-json-value") as HTMLTextAreaElement).value
    ).toContain('"requestId": "request-2"');
  });

  it("refuses to submit when the configured RPC chain no longer matches the request", async () => {
    const user = userEvent.setup();
    const signedProposal = makeProposal({
      wizardStage: "collect-signatures",
      signatureShares: nativeSigners.map((signer, index) => ({
        requestId: "request-1",
        participant: signer.pkh,
        signature: [mockBlsProof, mockBlsProofB, mockBlsProofC][index],
      })),
    });
    store.dispatch(multisigsActions.setNativePendingProposal(signedProposal));
    addTestAccount(store, coordinatorAccount);
    getNetworkChainIdMock.mockResolvedValue("OtherChain");
    renderCoordinator(coordinatorAccount);

    const submit = await screen.findByTestId("submit-native-request-button");
    await waitFor(() => expect(submit).toBeEnabled());
    await act(() => user.click(submit));

    await waitFor(() =>
      expect(mockToast).toHaveBeenCalledWith(
        expect.objectContaining({
          description: expect.stringMatching(/network changed|chain/i),
        })
      )
    );
    expect(getNetworkChainIdMock).toHaveBeenCalled();
    expect(aggregateSignatureMock).not.toHaveBeenCalled();
    expect(injectProposalMock).not.toHaveBeenCalled();
  });

  it("does not fall back to the selected network when the request network is unavailable", async () => {
    const user = userEvent.setup();
    const signedProposal = makeProposal({
      networkName: "removed-network",
      wizardStage: "collect-signatures",
      signatureShares: nativeSigners.map((signer, index) => ({
        requestId: "request-1",
        participant: signer.pkh,
        signature: [mockBlsProof, mockBlsProofB, mockBlsProofC][index],
      })),
    });
    store.dispatch(multisigsActions.setNativePendingProposal(signedProposal));
    addTestAccount(store, coordinatorAccount);
    renderCoordinator(coordinatorAccount);

    const submit = await screen.findByTestId("submit-native-request-button");
    await waitFor(() => expect(submit).toBeEnabled());
    await act(() => user.click(submit));

    await waitFor(() =>
      expect(mockToast).toHaveBeenCalledWith(
        expect.objectContaining({
          description: expect.stringMatching(/network/i),
        })
      )
    );
    expect(aggregateSignatureMock).not.toHaveBeenCalled();
    expect(injectProposalMock).not.toHaveBeenCalled();
  });
});

describe("<NativeMultisigRequestWizardModal /> participant", () => {
  it("validates pasted requests and lets the participant sign, copy and sign as another local participant", async () => {
    const user = userEvent.setup();
    mockClipboard();
    addTestAccount(store, accountA);
    addTestAccount(store, accountB);
    const noReadyRequest = makeParticipantRequest();
    const localSigners = [
      { ...mockBlsAddress(), publicKey: mockBlsPublicKey, proof: mockBlsProof, label: "One" },
      { ...mockBlsAddressB(), publicKey: mockBlsPublicKeyB, proof: mockBlsProofB, label: "Two" },
    ];
    const readyForTwo = createNativeMultisigReady(
      mockNativeMultisigAccount(0, { proof: mockBlsProof, threshold: 2, signers: localSigners }),
      { networkName: MAINNET.name, chainId: "NetX", label: "Team Multisig" }
    );
    const validRequest = { ...noReadyRequest, ready: readyForTwo };

    renderParticipant(mockBlsAddressB().pkh);
    expect(screen.getByTestId("wizard-role-badge")).toHaveTextContent("Participant");
    expect(screen.queryByTestId("back-button")).not.toBeInTheDocument();

    pasteJson("native-signing-request-input", {
      ...noReadyRequest,
      networkName: "shadownet",
    });
    await act(() => user.click(screen.getByTestId("continue-signing-request-button")));
    expect(await screen.findByTestId("native-signing-request-input-error")).toHaveTextContent(
      "This signing request is for shadownet. Switch to that network first."
    );

    getNetworkChainIdMock.mockResolvedValueOnce("OtherChain");
    pasteJson("native-signing-request-input", noReadyRequest);
    await act(() => user.click(screen.getByTestId("continue-signing-request-button")));
    expect(await screen.findByTestId("native-signing-request-input-error")).toHaveTextContent(
      "This signing request is for a different network chain."
    );

    getNetworkChainIdMock.mockResolvedValue("NetX");
    pasteJson("native-signing-request-input", {
      ...noReadyRequest,
      expiresAt: 1000,
      createdAt: 1,
    });
    await act(() => user.click(screen.getByTestId("continue-signing-request-button")));
    expect(await screen.findByTestId("native-signing-request-input-error")).toHaveTextContent(
      "This signing request has expired"
    );

    pasteJson("native-signing-request-input", validRequest);
    await act(() => user.click(screen.getByTestId("continue-signing-request-button")));
    expect(
      await screen.findByTestId("signing-request-multisig-name")
    ).toHaveTextContent("Native Multisig");
    expect(screen.getByTestId("signing-request-review")).toBeInTheDocument();
    expect(screen.getByTestId("decoded-signing-operation-0")).toHaveTextContent("Send");
    expect(
      within(screen.getByTestId("signing-participant-select")).getByTestId(
        `selected-address-tile-${mockBlsAddressB().pkh}`
      )
    ).toBeInTheDocument();
    const added = store.getState().multisigs.items.find(
      account => account.address.pkh === mockBlsAddress().pkh
    );
    expect(added).toEqual(
      expect.objectContaining({
        publicKey: mockBlsPublicKey,
        threshold: 2,
        proof: mockBlsProof,
      })
    );

    expect(screen.getByTestId("back-button")).toBeInTheDocument();
    await act(() => user.click(screen.getByTestId("back-button")));
    expect(screen.getByTestId("native-signing-request-input")).toHaveValue(
      JSON.stringify(validRequest)
    );
    expect(screen.queryByTestId("signing-request-review")).not.toBeInTheDocument();
    expect(screen.queryByTestId("back-button")).not.toBeInTheDocument();
    await act(() => user.click(screen.getByTestId("continue-signing-request-button")));
    expect(await screen.findByTestId("signing-request-review")).toBeInTheDocument();
    expect(
      within(screen.getByTestId("signing-participant-select")).getByTestId(
        `selected-address-tile-${mockBlsAddressB().pkh}`
      )
    ).toBeInTheDocument();

    await act(() => user.click(screen.getByTestId("sign-native-request-button")));
    await submitPassword(user);
    const shareValue = await screen.findByTestId("native-signature-share-json-value");
    const shareJson = (shareValue as HTMLTextAreaElement).value;
    const packet = parseNativeMultisigSignatureShare(shareJson);
    expect(packet.requestId).toBe("request-1");
    expect(packet.participant).toBe(mockBlsAddressB().pkh);
    expect(packet.signature).toMatch(/^BLsig/);
    await act(() => user.click(screen.getByTestId("native-signature-share-json-copy")));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(shareJson));

    const signAnother = screen.getByTestId("sign-as-another-participant");
    expect(signAnother).toBeInTheDocument();
    expect(screen.queryByTestId("back-button")).not.toBeInTheDocument();
    await act(() => user.click(signAnother));
    expect(screen.getByTestId("back-button")).toBeInTheDocument();
    expect(
      within(await screen.findByTestId("signing-participant-select")).getByTestId(
        `selected-address-tile-${mockBlsAddress().pkh}`
      )
    ).toBeInTheDocument();
    await act(() => user.click(screen.getByTestId("sign-native-request-button")));
    await submitPassword(user);
    const secondShareValue = (await screen.findByTestId(
      "native-signature-share-json-value"
    )) as HTMLTextAreaElement;
    const secondShare = parseNativeMultisigSignatureShare(secondShareValue.value);
    expect(secondShare.participant).toBe(mockBlsAddress().pkh);
    expect(screen.queryByTestId("sign-as-another-participant")).not.toBeInTheDocument();
    await act(() => user.click(screen.getByTestId("finish-signing-request")));
  });

  it("blocks a request without local participants and a missing multisig without embedded ready", async () => {
    const user = userEvent.setup();
    addTestAccount(store, accountA);

    const noLocal = makeParticipantRequest(undefined, {
      participants: [mockBlsAddressB().pkh, mockBlsAddressC().pkh],
    });
    renderParticipant();
    pasteJson("native-signing-request-input", noLocal);
    await act(() => user.click(screen.getByTestId("continue-signing-request-button")));
    expect(await screen.findByTestId("native-signing-request-input-error")).toHaveTextContent(
      "No local tz4 account is a participant in this multisig."
    );

    const noMultisig = makeParticipantRequest();
    pasteJson("native-signing-request-input", noMultisig);
    await act(() => user.click(screen.getByTestId("continue-signing-request-button")));
    expect(await screen.findByTestId("native-signing-request-input-error")).toHaveTextContent(
      "Add this multisig first with the invite JSON."
    );
  });

  it("allows signing when the multisig was added earlier and has the coordinator invite", async () => {
    const user = userEvent.setup();
    addTestAccount(store, accountA);
    const invite = createNativeMultisigInvite(
      mockNativeMultisigAccount(0, { proof: mockBlsProof }),
      { networkName: MAINNET.name, chainId: "NetX", label: "Team Multisig" }
    );
    expect(invite.type).toBe("native-multisig-invite");
    addTestAccount(
      store,
      mockNativeMultisigAccount(0, { proof: mockBlsProof, label: "Local Multisig" })
    );
    const request = makeParticipantRequest(undefined, {
      participants: [mockBlsAddress().pkh, mockBlsAddressB().pkh],
    });
    renderParticipant();

    pasteJson("native-signing-request-input", request);
    await act(() => user.click(screen.getByTestId("continue-signing-request-button")));
    expect(await screen.findByTestId("signing-request-review")).toBeInTheDocument();
    expect(screen.getByTestId("signing-participant")).toHaveTextContent("BLS One");
  });

  it("rejects a signing request whose embedded ready participants do not aggregate to its key", async () => {
    const user = userEvent.setup();
    addTestAccount(store, accountB);
    const mismatchedAccount = mockNativeMultisigAccount(0, {
      address: mockBlsAddress(),
      publicKey: mockBlsPublicKey,
      proof: mockBlsProof,
      threshold: 2,
      signers: [
        {
          ...mockBlsAddressB(),
          publicKey: mockBlsPublicKeyB,
          proof: mockBlsProofB,
          label: "Two",
        },
        {
          ...mockBlsAddressC(),
          publicKey: mockBlsPublicKeyC,
          proof: mockBlsProofC,
          label: "Three",
        },
      ],
    });
    const ready = createNativeMultisigReady(mismatchedAccount, {
      networkName: MAINNET.name,
      chainId: "NetX",
    });
    const request = makeParticipantRequest(ready, {
      participants: [mockBlsAddressB().pkh, mockBlsAddressC().pkh],
    });
    aggregateBlsPublicKeysMock.mockResolvedValueOnce({
      address: mockBlsAddressC(),
      publicKey: mockBlsPublicKeyC,
    });

    renderParticipant();
    pasteJson("native-signing-request-input", request);
    await act(() => user.click(screen.getByTestId("continue-signing-request-button")));

    expect(await screen.findByTestId("native-signing-request-input-error")).toHaveTextContent(
      /does not match.*participants|aggregate/i
    );
    expect(aggregateBlsPublicKeysMock).toHaveBeenCalledWith(
      [
        { publicKey: mockBlsPublicKeyB, proof: mockBlsProofB },
        { publicKey: mockBlsPublicKeyC, proof: mockBlsProofC },
      ],
      expect.anything()
    );
    expect(store.getState().multisigs.items).toHaveLength(0);
    expect(screen.queryByTestId("signing-request-review")).not.toBeInTheDocument();
  });

  it("rejects a signing request whose participants differ from the local multisig", async () => {
    const user = userEvent.setup();
    addTestAccount(store, accountA);
    addTestAccount(
      store,
      mockNativeMultisigAccount(0, {
        label: "Local Multisig",
        proof: mockBlsProof,
        threshold: 3,
        signers: nativeSigners,
      })
    );
    const mismatchRequest = makeParticipantRequest(undefined, {
      participants: [mockBlsAddress().pkh, mockBlsAddressB().pkh],
    });

    renderParticipant();
    pasteJson("native-signing-request-input", mismatchRequest);
    await act(() => user.click(screen.getByTestId("continue-signing-request-button")));

    expect(await screen.findByTestId("native-signing-request-input-error")).toHaveTextContent(
      /does not match.*local multisig|participants/i
    );
    expect(screen.queryByTestId("signing-request-review")).not.toBeInTheDocument();
  });

  it("rejects a signing request containing a contract origination", async () => {
    const user = userEvent.setup();
    addTestAccount(store, accountA);
    addTestAccount(
      store,
      mockNativeMultisigAccount(0, {
        label: "Local Multisig",
        proof: mockBlsProof,
      })
    );
    const unsignedBytes = await new LocalForger().forge({
      branch: requestBranch,
      contents: [
        {
          kind: OpKind.ORIGINATION,
          source: mockBlsAddress().pkh,
          fee: "1420",
          counter: "1",
          gas_limit: "1000",
          storage_limit: "60000",
          balance: "0",
          script: {
            code: [
              { prim: "parameter", args: [{ prim: "unit" }] },
              { prim: "storage", args: [{ prim: "unit" }] },
              {
                prim: "code",
                args: [
                  [
                    { prim: "CDR" },
                    { prim: "NIL", args: [{ prim: "operation" }] },
                    { prim: "PAIR" },
                  ],
                ],
              },
            ],
            storage: { prim: "Unit" },
          },
        } as OperationContents,
      ],
    });
    const requestWithOrigination = makeParticipantRequest(undefined, {
      unsignedBytes,
      watermarkedBytes: `03${unsignedBytes}`,
      operations: [
        {
          type: "contract_origination",
          sender: mockBlsAddress(),
          code: [],
          storage: {},
        },
      ],
    });

    renderParticipant();
    pasteJson("native-signing-request-input", requestWithOrigination);
    await act(() => user.click(screen.getByTestId("continue-signing-request-button")));

    expect(await screen.findByTestId("native-signing-request-input-error")).toHaveTextContent(
      /origination/i
    );
    expect(screen.queryByTestId("signing-request-review")).not.toBeInTheDocument();
  });
});
