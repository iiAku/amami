import { mockNativeMultisigAccount } from "@amami/core";
import {
  type AmamiStore,
  makeStore,
  networksActions,
} from "@amami/state";
import { MAINNET, mockBlsProof } from "@amami/tezos";
import { Dialog, Portal } from "@amami/components";
import { CustomError } from "@amami/utils";

import {
  act,
  render,
  screen,
  userEvent,
  waitFor,
} from "../../../../mocks/testUtils";

import { NativeMultisigReadyModal } from "./NativeMultisigReadyModal";

const getNetworkChainIdMock = vi.hoisted(() => vi.fn());

vi.mock("@amami/tezos", async () => ({
  ...(await vi.importActual("@amami/tezos")),
  getNetworkChainId: getNetworkChainIdMock,
}));

const writeText = vi.fn().mockResolvedValue(undefined);
const readText = vi.fn().mockResolvedValue("");
const mockClipboard = () =>
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText, readText },
  });

const account = mockNativeMultisigAccount(0, {
  label: "Team Multisig",
  proof: mockBlsProof,
});

const renderModal = () =>
  render(
    <Dialog.Root open>
      <Portal>
        <NativeMultisigReadyModal account={account} />
      </Portal>
    </Dialog.Root>,
    { store }
  );

let store: AmamiStore;

beforeEach(() => {
  vi.clearAllMocks();
  store = makeStore();
  store.dispatch(networksActions.setCurrent(MAINNET));
  getNetworkChainIdMock.mockResolvedValue("NetX");
  mockClipboard();
});

describe("<NativeMultisigReadyModal />", () => {
  it("regenerates a valid ready JSON for the selected network and copies it", async () => {
    const user = userEvent.setup();
    mockClipboard();
    renderModal();

    const field = (await screen.findByTestId(
      "native-ready-shared-json-value"
    )) as HTMLTextAreaElement;
    expect(screen.getByRole("heading", { name: "Final proof" })).toBeInTheDocument();
    expect(screen.getByTestId("native-ready-shared-json-copy")).toHaveTextContent(
      "Copy final proof JSON"
    );
    const ready = JSON.parse(field.value);
    expect(ready).toEqual(
      expect.objectContaining({
        type: "native-multisig-ready",
        version: 1,
        address: account.address.pkh,
        publicKey: account.publicKey,
        threshold: account.threshold,
        networkName: MAINNET.name,
        chainId: "NetX",
        label: "Team Multisig",
        proof: mockBlsProof,
      })
    );
    expect(ready.participants).toHaveLength(account.signers.length);
    expect(getNetworkChainIdMock).toHaveBeenCalledWith(MAINNET);

    await act(() => user.click(screen.getByTestId("native-ready-shared-json-copy")));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(field.value));
  });

  it("shows retry on chain ID errors and generates after retrying", async () => {
    const user = userEvent.setup();
    getNetworkChainIdMock
      .mockRejectedValueOnce(new CustomError("Node unavailable"))
      .mockResolvedValueOnce("NetX");
    renderModal();

    expect(await screen.findByTestId("native-ready-regenerate-error")).toHaveTextContent(
      "Node unavailable"
    );
    await act(() => user.click(screen.getByTestId("native-ready-regenerate-retry")));

    expect(
      await screen.findByTestId("native-ready-shared-json-value")
    ).toBeInTheDocument();
  });

  it("rejects an invalid stored proof", async () => {
    const invalid = { ...account, proof: "invalid" };
    render(
      <Dialog.Root open>
        <Portal>
          <NativeMultisigReadyModal account={invalid} />
        </Portal>
      </Dialog.Root>,
      { store }
    );

    expect(await screen.findByTestId("native-ready-regenerate-error")).toHaveTextContent(
      "The aggregated proof is not valid for this multisig"
    );
    expect(
      screen.queryByTestId("native-ready-shared-json-value")
    ).not.toBeInTheDocument();
  });
});
