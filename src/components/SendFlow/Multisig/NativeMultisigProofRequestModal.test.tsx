import {
  createNativeMultisigProofRequest,
  mockBlsSecretKeyAccount,
  mockNativeMultisigAccount,
  mockSecretKeyAccount,
} from "@amami/core";
import { type AmamiStore, makeStore, useGetSecretKey } from "@amami/state";
import {
  MAINNET,
  mockBlsAddress,
  mockBlsSecretKey,
  proveBlsPossession,
} from "@amami/tezos";
import { Dialog, Portal } from "@amami/components";

import { NativeMultisigProofRequestModal } from "./NativeMultisigProofRequestModal";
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

const getNetworkChainIdMock = vi.hoisted(() => vi.fn());

vi.mock("@amami/tezos", async () => ({
  ...(await vi.importActual("@amami/tezos")),
  getNetworkChainId: getNetworkChainIdMock,
}));

let store: AmamiStore;
const request = createNativeMultisigProofRequest(
  mockNativeMultisigAccount(0),
  MAINNET.name
);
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
        <NativeMultisigProofRequestModal account={accountToSign} />
      </Portal>
    </Dialog.Root>,
    { store }
  );

const pasteRequest = async (raw: string) => {
  const user = userEvent.setup();
  fireEvent.change(screen.getByTestId("reveal-proof-request"), {
    target: { value: raw },
  });
  await act(() => user.click(screen.getByRole("button", { name: "Continue" })));
};

describe("<NativeMultisigProofRequestModal />", () => {
  it("generates and copies a fragment from a reveal proof request", async () => {
    const user = userEvent.setup();
    const expectedFragment = await proveBlsPossession(
      mockBlsSecretKey,
      request.multisigPublicKey
    );
    renderModal();

    await pasteRequest(JSON.stringify(request));
    expect(screen.getByTestId("password")).toBeInTheDocument();

    await act(() => user.type(screen.getByTestId("password"), "password"));
    await act(() => user.tab());
    const submit = screen.getByRole("button", { name: "Submit" });
    await waitFor(() => expect(submit).toBeEnabled());
    await act(() => user.click(submit));

    const fragmentInput = await screen.findByTestId("generated-proof-fragment");
    expect(fragmentInput).toHaveValue(expectedFragment);
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });

    await act(() => user.click(screen.getByTestId("copy-generated-proof-fragment")));

    await waitFor(() => expect(writeText).toHaveBeenCalledWith(expectedFragment));
  });

  it("shows an error for an invalid request JSON", async () => {
    renderModal();

    await pasteRequest("not json");

    expect(screen.getByTestId("reveal-proof-request-error")).toHaveTextContent(
      "Paste a valid reveal proof request JSON"
    );
    expect(screen.queryByTestId("password")).not.toBeInTheDocument();
  });

  it("rejects a request for another network", async () => {
    renderModal();

    await pasteRequest(JSON.stringify({ ...request, networkName: "shadownet" }));

    expect(screen.getByTestId("reveal-proof-request-error")).toHaveTextContent(
      "This reveal proof request is for shadownet"
    );
  });

  it("rejects a request where the account is not a participant", async () => {
    renderModal(mockSecretKeyAccount(0));

    await pasteRequest(JSON.stringify(request));

    expect(screen.getByTestId("reveal-proof-request-error")).toHaveTextContent(
      "This account is not a participant in the requested multisig"
    );
  });

  it("rejects a request for another network chain", async () => {
    getNetworkChainIdMock.mockResolvedValue("OtherChain");
    const chainedRequest = createNativeMultisigProofRequest(
      mockNativeMultisigAccount(0),
      MAINNET.name,
      "NetX"
    );
    renderModal();

    await pasteRequest(JSON.stringify(chainedRequest));

    expect(await screen.findByTestId("reveal-proof-request-error")).toHaveTextContent(
      "This reveal proof request is for a different network chain"
    );
    expect(screen.queryByTestId("password")).not.toBeInTheDocument();
  });
});
