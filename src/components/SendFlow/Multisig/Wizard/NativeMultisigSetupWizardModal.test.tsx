import {
  type NativeMultisigAccount,
  createNativeMultisigInvite,
  createNativeMultisigParticipant,
  createNativeMultisigProofFragment,
  createNativeMultisigReady,
  mockBlsSecretKeyAccount,
  mockNativeMultisigAccount,
} from "@amami/core";
import {
  type AmamiStore,
  addTestAccount,
  makeStore,
  networksActions,
  useGetSecretKey,
} from "@amami/state";
import {
  MAINNET,
  SHADOWNET,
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

import { NativeMultisigSetupWizardModal } from "./NativeMultisigSetupWizardModal";
import {
  act,
  fireEvent,
  render,
  screen,
  userEvent,
  waitFor,
  within,
} from "../../../../mocks/testUtils";

const aggregateBlsPublicKeysMock = vi.hoisted(() => vi.fn());
const getNetworkChainIdMock = vi.hoisted(() => vi.fn());
const aggregateNativeMultisigProofMock = vi.hoisted(() => vi.fn());

vi.mock("@amami/tezos", async () => ({
  ...(await vi.importActual("@amami/tezos")),
  aggregateBlsPublicKeys: aggregateBlsPublicKeysMock,
  getNetworkChainId: getNetworkChainIdMock,
}));

vi.mock("@amami/core", async () => ({
  ...(await vi.importActual("@amami/core")),
  aggregateNativeMultisigProof: aggregateNativeMultisigProofMock,
}));

vi.mock("@amami/state", async () => ({
  ...(await vi.importActual("@amami/state")),
  useGetSecretKey: vi.fn(),
}));

const writeText = vi.fn().mockResolvedValue(undefined);
const readText = vi.fn().mockResolvedValue("");
const mockClipboard = () =>
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText, readText },
  });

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

let store: AmamiStore;

const getAccount = () => store.getState().multisigs.items[0] as NativeMultisigAccount;

const renderWizard = (initialAccount?: NativeMultisigAccount) =>
  render(
    <Dialog.Root open={true}>
      <Portal>
        <NativeMultisigSetupWizardModal initialAccount={initialAccount} />
      </Portal>
    </Dialog.Root>,
    { store }
  );

const pasteJson = (testId: string, value: unknown) => {
  fireEvent.change(screen.getByTestId(testId), {
    target: { value: JSON.stringify(value) },
  });
};

const selectWizardAccount = (testId: string, fromPkh: string, toPkh: string) => {
  const select = screen.getByTestId(testId);
  fireEvent.click(
    within(select).getByTestId(`selected-address-tile-${fromPkh}`)
  );
  fireEvent.mouseDown(screen.getByTestId(`suggestion-${toPkh}`));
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
  aggregateNativeMultisigProofMock.mockResolvedValue(mockBlsProof);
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

describe("<NativeMultisigSetupWizardModal />", () => {
  it("lets a coordinator add participants, create the multisig and collect fragments", async () => {
    const user = userEvent.setup();
    mockClipboard();
    addTestAccount(store, accountA);
    addTestAccount(store, accountB);
    renderWizard();

    expect(screen.getByTestId("native-multisig-role-chooser")).toBeInTheDocument();
    await act(() => user.click(screen.getByTestId("setup-role-coordinator")));
    await act(() => user.click(screen.getByTestId("back-button")));
    expect(screen.getByTestId("native-multisig-role-chooser")).toBeInTheDocument();
    await act(() => user.click(screen.getByTestId("setup-role-coordinator")));
    expect(screen.getByTestId("wizard-role-badge")).toHaveTextContent("Coordinator");
    expect(screen.getByText("All participants must sign every operation.")).toBeInTheDocument();
    expect(screen.getByTestId("min-participants-error")).toBeInTheDocument();

    await act(() =>
      user.click(screen.getByTestId(`owned-participant-${mockBlsAddress().pkh}`))
    );
    expect(screen.getByTestId("min-participants-error")).toBeInTheDocument();

    const participantPackage = createNativeMultisigParticipant({
      ...mockBlsAddressC(),
      publicKey: mockBlsPublicKeyC,
      proof: mockBlsProofC,
      label: "Carol",
    });
    pasteJson("participant-package-json", {
      ...participantPackage,
      publicKey: mockBlsPublicKeyB,
    });
    expect(screen.getByTestId("participant-package-json-error")).toHaveTextContent(
      "The participant package public key does not match its tz4 address"
    );
    expect(screen.getByTestId("add-participant-button")).toBeDisabled();

    pasteJson("participant-package-json", participantPackage);
    await act(() => user.click(screen.getByTestId("add-participant-button")));
    expect(
      screen.getByTestId(`native-participant-card-${mockBlsAddressC().pkh}`)
    ).toHaveTextContent("Carol");
    expect(
      screen.getByTestId(`native-participant-verified-${mockBlsAddressC().pkh}`)
    ).toBeInTheDocument();
    expect(screen.queryByTestId("min-participants-error")).not.toBeInTheDocument();

    await act(() => user.click(screen.getByTestId("review-multisig-button")));
    await waitFor(() => expect(aggregateBlsPublicKeysMock).toHaveBeenCalled());
    expect(aggregateBlsPublicKeysMock).toHaveBeenCalledWith(
      [
        { publicKey: mockBlsPublicKey, proof: mockBlsProof },
        { publicKey: mockBlsPublicKeyC, proof: mockBlsProofC },
      ],
      expect.anything()
    );

    expect(await screen.findByTestId("native-multisig-review-threshold")).toHaveTextContent(
      "2 out of 2"
    );
    fireEvent.change(screen.getByTestId("native-multisig-name"), {
      target: { value: "Team Multisig" },
    });
    await act(() => user.click(screen.getByTestId("back-button")));
    expect(
      screen.getByTestId(`native-participant-card-${mockBlsAddressC().pkh}`)
    ).toBeInTheDocument();
    await act(() => user.click(screen.getByTestId("review-multisig-button")));
    expect(await screen.findByTestId("native-multisig-review-threshold")).toHaveTextContent(
      "2 out of 2"
    );
    expect(screen.getByTestId("native-multisig-name")).toHaveValue("Team Multisig");
    await act(() => user.click(screen.getByTestId("create-native-multisig-button")));

    await waitFor(() => expect(store.getState().multisigs.items).toHaveLength(1));
    const created = getAccount();
    expect(created).toEqual(
      expect.objectContaining({
        label: "Team Multisig",
        threshold: 2,
        publicKey: mockBlsPublicKey,
        setup: {
          role: "coordinator",
          stage: "share-invite",
          networkName: MAINNET.name,
          chainId: "NetX",
        },
      })
    );
    expect(created.signers.map(signer => signer.pkh)).toEqual([
      mockBlsAddress().pkh,
      mockBlsAddressC().pkh,
    ]);
    expect(screen.queryByTestId("back-button")).not.toBeInTheDocument();

    const inviteValue = await screen.findByTestId("native-invite-json-value");
    expect((inviteValue as HTMLTextAreaElement).value).toContain(
      '"type": "native-multisig-invite"'
    );
    expect((inviteValue as HTMLTextAreaElement).value).toContain("Team Multisig");
    await act(() => user.click(screen.getByTestId("native-invite-json-copy")));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(expect.any(String)));
    expect(writeText.mock.calls[0][0]).toContain('"type": "native-multisig-invite"');

    await act(() => user.click(screen.getByTestId("invite-done-button")));
    expect(getAccount().setup?.stage).toBe("collect-proof-fragments");
    expect(
      screen.getByTestId(`proof-fragment-row-${mockBlsAddress().pkh}`)
    ).toHaveTextContent("Pending");
    expect(
      screen.getByTestId(`proof-fragment-row-${mockBlsAddressC().pkh}`)
    ).toHaveTextContent("Pending");
    expect(
      screen.queryByTestId(`generate-proof-fragment-${mockBlsAddressC().pkh}`)
    ).not.toBeInTheDocument();

    const fragmentA = await proveBlsPossession(mockBlsSecretKey, mockBlsPublicKey);
    const fragmentC = await proveBlsPossession(mockBlsSecretKeyC, mockBlsPublicKey);
    const packetC = createNativeMultisigProofFragment(
      created,
      mockBlsAddressC().pkh,
      fragmentC
    );

    pasteJson("proof-fragment-json", { ...packetC, participant: mockBlsAddressB().pkh });
    await act(() => user.click(screen.getByTestId("add-proof-fragment-button")));
    expect(await screen.findByTestId("proof-fragment-json-error")).toHaveTextContent(
      "The proof fragment belongs to an unknown participant"
    );
    expect(getAccount().proofFragments).toBeUndefined();

    const wrongSignature = await proveBlsPossession(mockBlsSecretKeyB, mockBlsPublicKey);
    pasteJson("proof-fragment-json", { ...packetC, signature: wrongSignature });
    await act(() => user.click(screen.getByTestId("add-proof-fragment-button")));
    expect(await screen.findByTestId("proof-fragment-json-error")).toHaveTextContent(
      "The proof fragment is not valid for this multisig"
    );

    pasteJson("proof-fragment-json", packetC);
    await act(() => user.click(screen.getByTestId("add-proof-fragment-button")));
    expect(
      screen.getByTestId(`proof-fragment-row-${mockBlsAddressC().pkh}`)
    ).toHaveTextContent("Received");
    expect(getAccount().proofFragments?.[mockBlsAddressC().pkh]).toBe(fragmentC);

    await act(() => user.click(screen.getByTestId("back-button")));
    await waitFor(() => expect(getAccount().setup?.stage).toBe("share-invite"));
    expect(await screen.findByTestId("native-invite-json-value")).toBeInTheDocument();
    expect(screen.queryByTestId("back-button")).not.toBeInTheDocument();
    await act(() => user.click(screen.getByTestId("invite-done-button")));
    expect(getAccount().setup?.stage).toBe("collect-proof-fragments");
    expect(
      screen.getByTestId(`proof-fragment-row-${mockBlsAddressC().pkh}`)
    ).toHaveTextContent("Received");

    await act(() =>
      user.click(screen.getByTestId(`generate-proof-fragment-${mockBlsAddress().pkh}`))
    );
    await submitPassword(user);
    expect(
      await screen.findByTestId(`proof-fragment-row-${mockBlsAddress().pkh}`)
    ).toHaveTextContent("Generated locally");
    expect(getAccount().proofFragments?.[mockBlsAddress().pkh]).toBe(fragmentA);

    await act(() => user.click(screen.getByTestId("aggregate-proof-button")));
    await waitFor(() => expect(aggregateNativeMultisigProofMock).toHaveBeenCalled());
    expect(aggregateNativeMultisigProofMock.mock.calls[0][1]).toEqual([
      fragmentA,
      fragmentC,
    ]);
    await waitFor(() => expect(getAccount().proof).toBe(mockBlsProof));
    expect(getAccount().setup?.stage).toBe("share-ready");
    expect(getAccount().proofFragments).toBeUndefined();
    expect(screen.queryByTestId("back-button")).not.toBeInTheDocument();

    const readyValue = await screen.findByTestId("native-ready-json-value");
    expect((readyValue as HTMLTextAreaElement).value).toContain(
      '"type": "native-multisig-ready"'
    );
    expect((readyValue as HTMLTextAreaElement).value).toContain(mockBlsProof);

    await act(() => user.click(screen.getByTestId("finish-coordinator-setup")));
    await waitFor(() => expect(getAccount().setup).toBeUndefined());
  });

  it("allows creating a multisig with only external participants and rejects duplicates", async () => {
    const user = userEvent.setup();
    renderWizard();
    await act(() => user.click(screen.getByTestId("setup-role-coordinator")));

    pasteJson(
      "participant-package-json",
      createNativeMultisigParticipant({
        ...mockBlsAddressB(),
        publicKey: mockBlsPublicKeyB,
        proof: mockBlsProofB,
        label: "Bob",
      })
    );
    await act(() => user.click(screen.getByTestId("add-participant-button")));
    pasteJson(
      "participant-package-json",
      createNativeMultisigParticipant({
        ...mockBlsAddressC(),
        publicKey: mockBlsPublicKeyC,
        proof: mockBlsProofC,
        label: "Carol",
      })
    );
    await act(() => user.click(screen.getByTestId("add-participant-button")));

    pasteJson(
      "participant-package-json",
      createNativeMultisigParticipant({
        ...mockBlsAddressB(),
        publicKey: mockBlsPublicKeyB,
        proof: mockBlsProofB,
        label: "Bob again",
      })
    );
    await act(() => user.click(screen.getByTestId("add-participant-button")));
    expect(screen.getByTestId("participant-package-json-error")).toHaveTextContent(
      "This participant is already in the participant list."
    );

    expect(screen.getByTestId("review-multisig-button")).toBeEnabled();
    await act(() => user.click(screen.getByTestId("review-multisig-button")));
    await screen.findByTestId("native-multisig-review-threshold");
    await act(() => user.click(screen.getByTestId("create-native-multisig-button")));
    await waitFor(() => expect(store.getState().multisigs.items).toHaveLength(1));
    expect(aggregateBlsPublicKeysMock).toHaveBeenCalledWith(
      [
        { publicKey: mockBlsPublicKeyB, proof: mockBlsProofB },
        { publicKey: mockBlsPublicKeyC, proof: mockBlsProofC },
      ],
      expect.anything()
    );
  });

  it("rejects duplicate existing multisig addresses during creation", async () => {
    const user = userEvent.setup();
    addTestAccount(store, mockNativeMultisigAccount(0));
    renderWizard();
    await act(() => user.click(screen.getByTestId("setup-role-coordinator")));

    pasteJson(
      "participant-package-json",
      createNativeMultisigParticipant({
        ...mockBlsAddressB(),
        publicKey: mockBlsPublicKeyB,
        proof: mockBlsProofB,
        label: "Bob",
      })
    );
    await act(() => user.click(screen.getByTestId("add-participant-button")));
    pasteJson(
      "participant-package-json",
      createNativeMultisigParticipant({
        ...mockBlsAddressC(),
        publicKey: mockBlsPublicKeyC,
        proof: mockBlsProofC,
        label: "Carol",
      })
    );
    await act(() => user.click(screen.getByTestId("add-participant-button")));
    await act(() => user.click(screen.getByTestId("review-multisig-button")));
    await screen.findByTestId("native-multisig-review-threshold");
    await act(() => user.click(screen.getByTestId("create-native-multisig-button")));

    expect(screen.getByTestId("native-multisig-create-error")).toHaveTextContent(
      "A multisig account with this address already exists."
    );
    expect(store.getState().multisigs.items).toHaveLength(1);
  });

  it("guides a participant through invite, fragment generation and final ready JSON", async () => {
    const user = userEvent.setup();
    mockClipboard();
    addTestAccount(store, accountA);
    addTestAccount(store, accountB);
    const coordinatorAccount = mockNativeMultisigAccount(0, {
      proof: mockBlsProof,
      signers: [
        { ...mockBlsAddress(), publicKey: mockBlsPublicKey, proof: mockBlsProof, label: "One" },
        {
          ...mockBlsAddressB(),
          publicKey: mockBlsPublicKeyB,
          proof: mockBlsProofB,
          label: "Two",
        },
      ],
      threshold: 2,
    });
    const invite = createNativeMultisigInvite(coordinatorAccount, {
      networkName: MAINNET.name,
      chainId: "NetX",
      label: "Coordinator Multisig",
    });
    const ready = createNativeMultisigReady(coordinatorAccount, {
      networkName: MAINNET.name,
      chainId: "NetX",
      label: "Coordinator Multisig",
    });

    const { unmount } = renderWizard();
    await act(() => user.click(screen.getByTestId("setup-role-participant")));
    expect(screen.getByTestId("wizard-role-badge")).toHaveTextContent("Participant");
    await act(() => user.click(screen.getByTestId("back-button")));
    expect(screen.getByTestId("native-multisig-role-chooser")).toBeInTheDocument();
    await act(() => user.click(screen.getByTestId("setup-role-participant")));
    expect(
      within(screen.getByTestId("participant-share-account-select")).getByTestId(
        `selected-address-tile-${mockBlsAddress().pkh}`
      )
    ).toBeInTheDocument();
    const participantValue = screen.getByTestId("native-participant-json-value");
    expect((participantValue as HTMLTextAreaElement).value).toContain(
      '"type": "native-multisig-participant"'
    );
    await act(() => user.click(screen.getByTestId("native-participant-json-copy")));
    await waitFor(() => expect(writeText).toHaveBeenCalled());
    await act(() => user.click(screen.getByTestId("participant-share-next")));
    expect(screen.getByTestId("back-button")).toBeInTheDocument();
    await act(() => user.click(screen.getByTestId("back-button")));
    expect(screen.getByTestId("participant-share-account-select")).toBeInTheDocument();
    await act(() => user.click(screen.getByTestId("participant-share-next")));

    pasteJson("native-invite-input", { ...invite, networkName: "shadownet" });
    await act(() => user.click(screen.getByTestId("continue-invite-button")));
    expect(await screen.findByTestId("native-invite-input-error")).toHaveTextContent(
      "This invite is for shadownet. Switch to that network first."
    );

    getNetworkChainIdMock.mockResolvedValueOnce("OtherChain");
    pasteJson("native-invite-input", invite);
    await act(() => user.click(screen.getByTestId("continue-invite-button")));
    expect(await screen.findByTestId("native-invite-input-error")).toHaveTextContent(
      "This invite is for a different network chain."
    );

    getNetworkChainIdMock.mockResolvedValue("NetX");
    pasteJson("native-invite-input", invite);
    await act(() => user.click(screen.getByTestId("continue-invite-button")));
    expect(await screen.findByTestId("add-invited-multisig")).toBeInTheDocument();
    expect(screen.getByText("2 of 2")).toBeInTheDocument();
    expect(screen.getByText("Two")).toBeInTheDocument();

    await act(() => user.click(screen.getByTestId("back-button")));
    expect(screen.getByTestId("native-invite-input")).toHaveValue(JSON.stringify(invite));
    expect(screen.queryByTestId("add-invited-multisig")).not.toBeInTheDocument();
    await act(() => user.click(screen.getByTestId("continue-invite-button")));
    expect(await screen.findByTestId("add-invited-multisig")).toBeInTheDocument();

    await act(() => user.click(screen.getByTestId("add-invited-multisig")));
    await waitFor(() => expect(store.getState().multisigs.items).toHaveLength(1));
    const added = getAccount();
    expect(added.setup).toEqual({
      role: "participant",
      stage: "generate-proof-fragment",
      networkName: MAINNET.name,
      chainId: "NetX",
    });
    expect(added.proof).toBeUndefined();

    expect(screen.getByTestId("participant-fragment-account-select")).toBeInTheDocument();
    expect(screen.queryByTestId("back-button")).not.toBeInTheDocument();
    await act(() => user.click(screen.getByTestId("generate-participant-fragment")));
    await submitPassword(user);

    const fragmentValue = await screen.findByTestId("native-proof-fragment-json-value");
    expect((fragmentValue as HTMLTextAreaElement).value).toContain(
      '"type": "native-multisig-proof-fragment"'
    );
    expect(JSON.parse((fragmentValue as HTMLTextAreaElement).value).participant).toBe(
      mockBlsAddress().pkh
    );
    expect(screen.getByTestId("participant-fragment-progress")).toHaveTextContent(
      "1 of 2 local participant fragments generated"
    );
    expect(screen.getByTestId("participant-fragment-continue")).toBeDisabled();
    expect(
      within(screen.getByTestId("participant-fragment-account-select")).getByTestId(
        `selected-address-tile-${mockBlsAddress().pkh}`
      )
    ).toBeInTheDocument();
    expect(getAccount().setup?.stage).toBe("generate-proof-fragment");

    selectWizardAccount(
      "participant-fragment-account-select",
      mockBlsAddress().pkh,
      mockBlsAddressB().pkh
    );
    expect(screen.queryByTestId("native-proof-fragment-json-value")).not.toBeInTheDocument();
    await act(() => user.click(screen.getByTestId("generate-participant-fragment")));
    await submitPassword(user);
    const secondFragmentValue = await screen.findByTestId(
      "native-proof-fragment-json-value"
    );
    expect(JSON.parse((secondFragmentValue as HTMLTextAreaElement).value).participant).toBe(
      mockBlsAddressB().pkh
    );
    expect(screen.getByTestId("participant-fragment-progress")).toHaveTextContent(
      "2 of 2 local participant fragments generated"
    );
    expect(screen.getByTestId("participant-fragment-continue")).toBeEnabled();

    await act(() => user.click(screen.getByTestId("participant-fragment-continue")));
    expect(screen.getByTestId("native-ready-input")).toBeInTheDocument();
    expect(screen.getByTestId("participant-complete-later")).toBeInTheDocument();
    expect(screen.queryByTestId("back-button")).not.toBeInTheDocument();
    expect(getAccount().setup?.stage).toBe("awaiting-ready");

    await act(() => user.click(screen.getByTestId("participant-complete-later")));
    expect(getAccount().setup?.stage).toBe("awaiting-ready");

    unmount();
    renderWizard(getAccount());
    expect(await screen.findByTestId("native-ready-input")).toBeInTheDocument();
    pasteJson("native-ready-input", { ...ready, chainId: "OtherChain" });
    await act(() => user.click(screen.getByTestId("save-ready-button")));
    expect(await screen.findByTestId("native-ready-input-error")).toHaveTextContent(
      "This ready package is for a different network chain."
    );

    pasteJson("native-ready-input", ready);
    await act(() => user.click(screen.getByTestId("save-ready-button")));
    expect(
      await screen.findByText("The multisig is ready in your Amami")
    ).toBeInTheDocument();
    expect(getAccount().proof).toBe(mockBlsProof);
    expect(getAccount().setup).toBeUndefined();
  });

  it("blocks participant fragment generation when no local tz4 account matches", async () => {
    const user = userEvent.setup();
    addTestAccount(store, accountA);
    const coordinatorAccount = mockNativeMultisigAccount(0, {
      proof: mockBlsProof,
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
      threshold: 2,
    });
    const invite = createNativeMultisigInvite(coordinatorAccount, {
      networkName: MAINNET.name,
      chainId: "NetX",
    });

    renderWizard();
    await act(() => user.click(screen.getByTestId("setup-role-participant")));
    await act(() => user.click(screen.getByTestId("participant-share-next")));
    pasteJson("native-invite-input", invite);
    await act(() => user.click(screen.getByTestId("continue-invite-button")));
    const addInvited = await screen.findByTestId("add-invited-multisig");
    await act(() => user.click(addInvited));

    expect(await screen.findByTestId("no-local-participant-error")).toHaveTextContent(
      "No local tz4 account matches a participant in this multisig"
    );
    expect(screen.queryByTestId("generate-participant-fragment")).not.toBeInTheDocument();
  });

  it("rejects an invite whose participants do not aggregate to the advertised multisig key", async () => {
    const user = userEvent.setup();
    addTestAccount(store, accountA);
    const mismatchedAccount = mockNativeMultisigAccount(0, {
      address: mockBlsAddress(),
      publicKey: mockBlsPublicKey,
      proof: undefined,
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
    const invite = createNativeMultisigInvite(mismatchedAccount, {
      networkName: MAINNET.name,
      chainId: "NetX",
      label: "Mismatched Multisig",
    });
    aggregateBlsPublicKeysMock.mockResolvedValueOnce({
      address: mockBlsAddressC(),
      publicKey: mockBlsPublicKeyC,
    });

    renderWizard();
    await act(() => user.click(screen.getByTestId("setup-role-participant")));
    await act(() => user.click(screen.getByTestId("participant-share-next")));
    pasteJson("native-invite-input", invite);
    await act(() => user.click(screen.getByTestId("continue-invite-button")));

    expect(await screen.findByTestId("native-invite-input-error")).toHaveTextContent(
      /does not match.*participants|aggregate/i
    );
    expect(aggregateBlsPublicKeysMock).toHaveBeenCalledWith(
      [
        { publicKey: mockBlsPublicKeyB, proof: mockBlsProofB },
        { publicKey: mockBlsPublicKeyC, proof: mockBlsProofC },
      ],
      expect.anything()
    );
    expect(screen.queryByTestId("add-invited-multisig")).not.toBeInTheDocument();
  });

  it("rejects a final proof whose participants do not aggregate to the multisig key", async () => {
    const user = userEvent.setup();
    mockClipboard();
    addTestAccount(store, accountB);
    const mismatchedAccount = mockNativeMultisigAccount(0, {
      address: mockBlsAddress(),
      publicKey: mockBlsPublicKey,
      proof: undefined,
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
      setup: {
        role: "participant",
        stage: "awaiting-ready",
        networkName: MAINNET.name,
        chainId: "NetX",
      },
    });
    addTestAccount(store, mismatchedAccount);
    const ready = createNativeMultisigReady(
      mockNativeMultisigAccount(0, {
        address: mockBlsAddress(),
        publicKey: mockBlsPublicKey,
        proof: mockBlsProof,
        threshold: 2,
        signers: mismatchedAccount.signers,
      }),
      { networkName: MAINNET.name, chainId: "NetX" }
    );
    aggregateBlsPublicKeysMock.mockResolvedValueOnce({
      address: mockBlsAddressC(),
      publicKey: mockBlsPublicKeyC,
    });

    renderWizard(mismatchedAccount);
    await screen.findByTestId("native-ready-input");
    pasteJson("native-ready-input", ready);
    await act(() => user.click(screen.getByTestId("save-ready-button")));

    expect(await screen.findByTestId("native-ready-input-error")).toHaveTextContent(
      /does not match.*participants|aggregate/i
    );
    expect(aggregateBlsPublicKeysMock).toHaveBeenCalled();
    expect(getAccount().proof).toBeUndefined();
  });

  it("keeps the participant fragment available after closing and reopening setup", async () => {
    const user = userEvent.setup();
    mockClipboard();
    addTestAccount(store, accountA);
    const coordinatorAccount = mockNativeMultisigAccount(0, {
      proof: mockBlsProof,
      threshold: 2,
      signers: [
        {
          ...mockBlsAddress(),
          publicKey: mockBlsPublicKey,
          proof: mockBlsProof,
          label: "One",
        },
        {
          ...mockBlsAddressB(),
          publicKey: mockBlsPublicKeyB,
          proof: mockBlsProofB,
          label: "Two",
        },
      ],
    });
    const invite = createNativeMultisigInvite(coordinatorAccount, {
      networkName: MAINNET.name,
      chainId: "NetX",
    });

    const { unmount } = renderWizard();
    await act(() => user.click(screen.getByTestId("setup-role-participant")));
    await act(() => user.click(screen.getByTestId("participant-share-next")));
    pasteJson("native-invite-input", invite);
    await act(() => user.click(screen.getByTestId("continue-invite-button")));
    const addInvited = await screen.findByTestId("add-invited-multisig");
    await act(() => user.click(addInvited));
    const generateFragment = await screen.findByTestId("generate-participant-fragment");
    await act(() => user.click(generateFragment));
    await submitPassword(user);
    const fragmentField = (await screen.findByTestId(
      "native-proof-fragment-json-value"
    )) as HTMLTextAreaElement;
    const fragmentJson = fragmentField.value;

    unmount();
    renderWizard(getAccount());

    expect(
      (await screen.findByTestId("native-proof-fragment-json-value")) as HTMLTextAreaElement
    ).toHaveValue(fragmentJson);
    expect(screen.getByTestId("participant-fragment-progress")).toHaveTextContent(
      "1 of 1 local participant fragments generated"
    );
    expect(screen.getByTestId("participant-fragment-continue")).toBeEnabled();
    expect(screen.queryByTestId("native-ready-input")).not.toBeInTheDocument();
  });

  it("lets a participant holding multiple local signers keep generating fragments", async () => {
    const user = userEvent.setup();
    mockClipboard();
    addTestAccount(store, accountA);
    addTestAccount(store, accountB);
    const coordinatorAccount = mockNativeMultisigAccount(0, {
      proof: mockBlsProof,
      threshold: 2,
      signers: [
        {
          ...mockBlsAddress(),
          publicKey: mockBlsPublicKey,
          proof: mockBlsProof,
          label: "One",
        },
        {
          ...mockBlsAddressB(),
          publicKey: mockBlsPublicKeyB,
          proof: mockBlsProofB,
          label: "Two",
        },
      ],
    });
    const invite = createNativeMultisigInvite(coordinatorAccount, {
      networkName: MAINNET.name,
      chainId: "NetX",
    });

    const { unmount } = renderWizard();
    await act(() => user.click(screen.getByTestId("setup-role-participant")));
    await act(() => user.click(screen.getByTestId("participant-share-next")));
    pasteJson("native-invite-input", invite);
    await act(() => user.click(screen.getByTestId("continue-invite-button")));
    const addInvited = await screen.findByTestId("add-invited-multisig");
    await act(() => user.click(addInvited));
    expect(await screen.findByTestId("participant-fragment-account-select")).toBeInTheDocument();

    await act(() => user.click(screen.getByTestId("generate-participant-fragment")));
    await submitPassword(user);
    const firstFragment = await screen.findByTestId("native-proof-fragment-json-value");
    expect(JSON.parse((firstFragment as HTMLTextAreaElement).value).participant).toBe(
      mockBlsAddress().pkh
    );
    expect(screen.getByTestId("participant-fragment-progress")).toHaveTextContent(
      "1 of 2 local participant fragments generated"
    );
    expect(screen.getByTestId("participant-fragment-continue")).toBeDisabled();
    expect(
      within(screen.getByTestId("participant-fragment-account-select")).getByTestId(
        `selected-address-tile-${mockBlsAddress().pkh}`
      )
    ).toBeInTheDocument();

    selectWizardAccount(
      "participant-fragment-account-select",
      mockBlsAddress().pkh,
      mockBlsAddressB().pkh
    );
    expect(screen.queryByTestId("native-proof-fragment-json-value")).not.toBeInTheDocument();
    await act(() => user.click(screen.getByTestId("generate-participant-fragment")));
    await submitPassword(user);
    const secondFragment = await screen.findByTestId("native-proof-fragment-json-value");
    expect(JSON.parse((secondFragment as HTMLTextAreaElement).value).participant).toBe(
      mockBlsAddressB().pkh
    );
    expect(screen.getByTestId("participant-fragment-progress")).toHaveTextContent(
      "2 of 2 local participant fragments generated"
    );
    expect(screen.getByTestId("participant-fragment-continue")).toBeEnabled();

    const storedFragments = getAccount().proofFragments;
    expect(storedFragments?.[mockBlsAddress().pkh]).toBeDefined();
    expect(storedFragments?.[mockBlsAddressB().pkh]).toBeDefined();
    expect(storedFragments?.[mockBlsAddress().pkh]).not.toBe(
      storedFragments?.[mockBlsAddressB().pkh]
    );

    selectWizardAccount(
      "participant-fragment-account-select",
      mockBlsAddressB().pkh,
      mockBlsAddress().pkh
    );
    const selectedFirstFragment = screen.getByTestId("native-proof-fragment-json-value");
    expect(JSON.parse((selectedFirstFragment as HTMLTextAreaElement).value).participant).toBe(
      mockBlsAddress().pkh
    );
    expect(screen.getByTestId("participant-fragment-continue")).toBeEnabled();

    unmount();
    renderWizard(getAccount());
    const reopenedFragment = await screen.findByTestId("native-proof-fragment-json-value");
    expect(JSON.parse((reopenedFragment as HTMLTextAreaElement).value).participant).toBe(
      mockBlsAddress().pkh
    );
    expect(screen.getByTestId("participant-fragment-progress")).toHaveTextContent(
      "2 of 2 local participant fragments generated"
    );
    expect(screen.getByTestId("participant-fragment-continue")).toBeEnabled();
  });

  it("rejects resuming a saved setup on a different selected network", async () => {
    const setupNetworkAccount = mockNativeMultisigAccount(0, {
      proof: undefined,
      label: "Mainnet Multisig",
      setup: {
        role: "coordinator",
        stage: "collect-proof-fragments",
        networkName: MAINNET.name,
        chainId: "NetX",
      },
      proofFragments: {
        [mockBlsAddress().pkh]: mockBlsProof,
        [mockBlsAddressB().pkh]: mockBlsProofB,
      },
    });
    store.dispatch(networksActions.setCurrent(SHADOWNET));
    addTestAccount(store, setupNetworkAccount);

    renderWizard(setupNetworkAccount);

    expect(await screen.findByTestId("native-multisig-network-error")).toHaveTextContent(
      /mainnet/i
    );
    expect(aggregateNativeMultisigProofMock).not.toHaveBeenCalled();
  });
  it("rejects resuming a saved setup when the current chain no longer matches its saved chain", async () => {
    const setupChainAccount = mockNativeMultisigAccount(0, {
      proof: undefined,
      label: "Chain Multisig",
      setup: {
        role: "coordinator",
        stage: "collect-proof-fragments",
        networkName: MAINNET.name,
        chainId: "SavedChain",
      },
      proofFragments: {
        [mockBlsAddress().pkh]: mockBlsProof,
        [mockBlsAddressB().pkh]: mockBlsProofB,
      },
    });
    addTestAccount(store, setupChainAccount);
    getNetworkChainIdMock.mockResolvedValue("OtherChain");

    renderWizard(setupChainAccount);

    expect(await screen.findByTestId("native-multisig-network-error")).toHaveTextContent(
      /chain|network/i
    );
    expect(getNetworkChainIdMock).toHaveBeenCalled();
    expect(aggregateNativeMultisigProofMock).not.toHaveBeenCalled();
    expect(screen.queryByTestId("native-multisig-setup-wizard")).not.toBeInTheDocument();
  });

  it("shows a readable error when the saved setup chain cannot be verified", async () => {
    const setupChainAccount = mockNativeMultisigAccount(0, {
      proof: undefined,
      label: "Chain Multisig",
      setup: {
        role: "coordinator",
        stage: "collect-proof-fragments",
        networkName: MAINNET.name,
        chainId: "SavedChain",
      },
      proofFragments: {
        [mockBlsAddress().pkh]: mockBlsProof,
        [mockBlsAddressB().pkh]: mockBlsProofB,
      },
    });
    addTestAccount(store, setupChainAccount);
    getNetworkChainIdMock.mockRejectedValue(new Error("Node unavailable"));

    renderWizard(setupChainAccount);

    expect(await screen.findByTestId("native-multisig-network-error")).toHaveTextContent(
      /could not verify|chain/i
    );
    expect(screen.queryByTestId("native-multisig-setup-wizard")).not.toBeInTheDocument();
    expect(aggregateNativeMultisigProofMock).not.toHaveBeenCalled();
  });

});
