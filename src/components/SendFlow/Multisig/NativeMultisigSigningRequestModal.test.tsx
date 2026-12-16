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

vi.mock("@amami/state", async () => ({
  ...(await vi.importActual("@amami/state")),
  useGetSecretKey: vi.fn(),
}));

let store: AmamiStore;
const request = {
  type: "native-multisig-request",
  version: 1,
  id: "request-1",
  multisigAddress: mockBlsAddress().pkh,
  multisigPublicKey: mockBlsPublicKey,
  networkName: MAINNET.name,
  participants: [mockBlsAddress().pkh, mockBlsAddressB().pkh],
  watermarkedBytes: "03aabbcc",
};
const account = mockBlsSecretKeyAccount("BLS One", { address: mockBlsAddress() });

beforeEach(() => {
  vi.clearAllMocks();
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
  it("signs a request and copies the signature share JSON", async () => {
    const user = userEvent.setup();
    const expectedSignature = await signBlsMessage(
      mockBlsSecretKey,
      request.watermarkedBytes
    );
    renderModal();

    await pasteRequest(JSON.stringify(request));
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

    expect(screen.getByTestId("signing-request-error")).toHaveTextContent(
      "Paste a valid signing request JSON"
    );
    expect(screen.queryByTestId("password")).not.toBeInTheDocument();
  });

  it("rejects a request for another network", async () => {
    renderModal();

    await pasteRequest(JSON.stringify({ ...request, networkName: "shadownet" }));

    expect(screen.getByTestId("signing-request-error")).toHaveTextContent(
      "This signing request is for shadownet"
    );
  });

  it("rejects a request where the account is not a participant", async () => {
    renderModal(mockSecretKeyAccount(0));

    await pasteRequest(JSON.stringify(request));

    expect(screen.getByTestId("signing-request-error")).toHaveTextContent(
      "This account is not a participant in the requested multisig"
    );
  });
});
