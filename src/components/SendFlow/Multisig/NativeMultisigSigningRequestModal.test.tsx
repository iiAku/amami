import {
  mockBlsSecretKeyAccount,
  mockSecretKeyAccount,
} from "@amami/core";
import { type AmamiStore, makeStore, useGetSecretKey } from "@amami/state";
import {
  MAINNET,
  mockBlsAddress,
  mockBlsAddressB,
  mockBlsPublicKey,
  mockBlsSecretKey,
  signBlsMessage,
} from "@amami/tezos";
import { Dialog, Portal } from "@amami/components";

import { NativeMultisigSigningRequestModal } from "./NativeMultisigSigningRequestModal";
import {
  act,
  fireEvent,
  render,
  screen,
  userEvent,
  waitFor,
} from "../../../mocks/testUtils";

const getNetworkChainIdMock = vi.hoisted(() => vi.fn());

vi.mock("@amami/state", async () => ({
  ...(await vi.importActual("@amami/state")),
  useGetSecretKey: vi.fn(),
}));

vi.mock("@amami/tezos", async () => ({
  ...(await vi.importActual("@amami/tezos")),
  getNetworkChainId: getNetworkChainIdMock,
}));

let store: AmamiStore;
const unsignedBytes =
  "95564d877fe9b5d1f90ad501799e63d25ed0f676381b7b4678f404c9e1d8bd9a6c03fe00d873adea310ab7e9642fd5ab769489614c378c0b01e80700904e000357d97af08311b65903651cadbcba5cb363a9356300";
const request = {
  type: "native-multisig-request",
  version: 1,
  id: "request-1",
  multisigAddress: mockBlsAddress().pkh,
  multisigPublicKey: mockBlsPublicKey,
  networkName: MAINNET.name,
  chainId: "NetX",
  participants: [mockBlsAddress().pkh, mockBlsAddressB().pkh],
  unsignedBytes,
  watermarkedBytes: `03${unsignedBytes}`,
  expiresAt: 1893456000000,
};
const account = mockBlsSecretKeyAccount("BLS One", { address: mockBlsAddress() });

beforeEach(() => {
  vi.clearAllMocks();
  getNetworkChainIdMock.mockResolvedValue("NetX");
  store = makeStore();
  vi.mocked(useGetSecretKey).mockReturnValue(
    (() => Promise.resolve(mockBlsSecretKey)) as any
  );
});

const renderModal = (accountToSign = account) =>
  render(
    <Dialog.Root open={true}>
      <Portal>
        <NativeMultisigSigningRequestModal account={accountToSign} />
      </Portal>
    </Dialog.Root>,
    { store }
  );

const pasteRequest = async (raw: string) => {
  const user = userEvent.setup();
  fireEvent.change(screen.getByTestId("signing-request"), {
    target: { value: raw },
  });
  await act(() => user.click(screen.getByRole("button", { name: "Continue" })));
};

describe("<NativeMultisigSigningRequestModal />", () => {
  it("shows the decoded request before asking for the password and signs it", async () => {
    const user = userEvent.setup();
    const expectedSignature = await signBlsMessage(
      mockBlsSecretKey,
      request.watermarkedBytes
    );
    renderModal();

    await pasteRequest(JSON.stringify(request));

    expect(await screen.findByTestId("signing-request-review")).toBeInTheDocument();
    expect(getNetworkChainIdMock).toHaveBeenCalledWith(MAINNET);
    expect(screen.getByTestId("signing-request-fee-value")).toHaveTextContent("0.00142");
    expect(screen.getByTestId("decoded-signing-operation-0")).toHaveTextContent("Send");
    expect(screen.getByTestId("decoded-signing-operation-0")).toHaveTextContent("0.01");
    expect(screen.getByTestId("decoded-signing-operation-0")).toHaveTextContent(
      mockBlsAddressB().pkh.slice(0, 5)
    );
    expect(screen.getByText("This account")).toBeInTheDocument();
    expect(screen.queryByTestId("password")).not.toBeInTheDocument();

    await act(() => user.click(screen.getByTestId("review-signing-request-submit")));
    expect(screen.getByTestId("password")).toBeInTheDocument();

    await act(() => user.type(screen.getByTestId("password"), "password"));
    await act(() => user.tab());
    const submit = screen.getByRole("button", { name: "Submit" });
    await waitFor(() => expect(submit).toBeEnabled());
    await act(() => user.click(submit));

    const shareInput = await screen.findByTestId("generated-signature-share");
    const expectedShare = {
      participant: account.address.pkh,
      signature: expectedSignature,
    };
    expect(shareInput).toHaveValue(JSON.stringify(expectedShare, null, 2));

    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    await act(() => user.click(screen.getByTestId("copy-generated-signature-share")));

    await waitFor(() =>
      expect(writeText).toHaveBeenCalledWith(JSON.stringify(expectedShare, null, 2))
    );
  });

  it("shows an error for an invalid request JSON", async () => {
    renderModal();

    await pasteRequest("not json");

    expect(await screen.findByTestId("signing-request-error")).toHaveTextContent(
      "Paste a valid signing request JSON"
    );
    expect(screen.queryByTestId("signing-request-review")).not.toBeInTheDocument();
    expect(screen.queryByTestId("password")).not.toBeInTheDocument();
  });

  it("rejects a request for another network", async () => {
    renderModal();

    await pasteRequest(JSON.stringify({ ...request, networkName: "shadownet" }));

    expect(await screen.findByTestId("signing-request-error")).toHaveTextContent(
      "This signing request is for shadownet"
    );
  });

  it("rejects a request for another network chain", async () => {
    getNetworkChainIdMock.mockResolvedValue("OtherChain");
    renderModal();

    await pasteRequest(JSON.stringify(request));

    expect(await screen.findByTestId("signing-request-error")).toHaveTextContent(
      "This signing request is for a different network chain"
    );
    expect(screen.queryByTestId("signing-request-review")).not.toBeInTheDocument();
  });

  it("rejects a request where the account is not a participant", async () => {
    renderModal(mockSecretKeyAccount(0));

    await pasteRequest(JSON.stringify(request));

    expect(await screen.findByTestId("signing-request-error")).toHaveTextContent(
      "This account is not a participant in the requested multisig"
    );
  });

  it("blocks signing an expired request", async () => {
    renderModal();

    await pasteRequest(JSON.stringify({ ...request, expiresAt: Date.now() - 1_000 }));

    expect(await screen.findByTestId("signing-request-expired")).toBeInTheDocument();
    expect(screen.getByTestId("review-signing-request-submit")).toBeDisabled();
  });
});
