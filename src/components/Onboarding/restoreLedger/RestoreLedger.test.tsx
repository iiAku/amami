import { mockToast } from "@amami/state";
import {
  type SupportedCurve,
  getLedgerPublicKeyPair,
  mockImplicitAddress,
} from "@amami/tezos";

import { RestoreLedger } from "./RestoreLedger";
import { act, render, screen, userEvent } from "../../../mocks/testUtils";

const closeModalMock = vi.fn(() => { });

vi.mock("@amami/tezos", async () => ({
  ...(await vi.importActual("@amami/tezos")),
  getLedgerPublicKeyPair: vi.fn(),
}));

const getPkMock = vi.mocked(getLedgerPublicKeyPair);

const DERIVATION_PATH = "44'/1729'/0'/0'";

const fixture = (curve: SupportedCurve = "ed25519") => {
  const account = {
    type: "ledger" as const,
    curve,
    derivationPath: DERIVATION_PATH,
    label: "Any Account",
  };
  return <RestoreLedger account={account} closeModal={closeModalMock} />;
};

beforeEach(() => {
  getPkMock.mockReset();
  closeModalMock.mockClear();
  mockToast.mockClear();
});

describe("<RestoreLedger />", () => {
  test.each([
    { curve: "ed25519" as const, pkh: mockImplicitAddress(0).pkh },
    { curve: "secp256k1" as const, pkh: "tz2V1jhdHEHk1WdJyFjEqRKd1HSDXDHRs8RH" },
    { curve: "p256" as const, pkh: "tz3e2DhEg6Hyvo8a68kj3RcQw4C9ywYaYC5P" },
  ])("success with $curve", async ({ curve, pkh }) => {
    const user = userEvent.setup();
    getPkMock.mockResolvedValue({ pk: "test", pkh });
    const { store } = render(fixture(curve));

    const confirmBtn = screen.getByRole("button", {
      name: "Export Public Key",
    });
    await act(() => user.click(confirmBtn));

    expect(mockToast).toHaveBeenCalledWith({
      description: "Account successfully created!",
      status: "success",
    });
    expect(closeModalMock).toHaveBeenCalledTimes(1);
    expect(getPkMock).toHaveBeenCalledTimes(1);
    expect(getPkMock).toHaveBeenCalledWith(DERIVATION_PATH, curve);
    expect(store.getState().accounts.items).toEqual([
      expect.objectContaining({
        type: "ledger",
        curve,
        derivationPath: DERIVATION_PATH,
        address: { type: "implicit", pkh },
      }),
    ]);
  });

  test("aborted by user", async () => {
    const user = userEvent.setup();
    getPkMock.mockRejectedValue(new Error());
    render(fixture());

    const confirmBtn = screen.getByRole("button", {
      name: "Export Public Key",
    });
    await act(() => user.click(confirmBtn));

    expect(mockToast).toHaveBeenCalledWith({
      description: "Ledger error. Error",
      status: "error",
      isClosable: true,
    });
    expect(confirmBtn).toBeEnabled();
  });
});
