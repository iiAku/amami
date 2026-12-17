import { mockToast } from "@amami/state";
import { type SupportedCurve, getLedgerPublicKeyPair } from "@amami/tezos";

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

const CURVES = [
  {
    curve: "ed25519" as const,
    pk: "edpkuwYWCugiYG7nMnVUdopFmyc3sbMSiLqsJHTQgGtVhtSdLSw6HG",
    pkh: "tz1UNer1ijeE9ndjzSszRduR3CzX49hoBUB3",
  },
  {
    curve: "secp256k1" as const,
    pk: "sppk7aVaRDWwyLRP3iL79sNavXktYCK8x3i7ywhZC9LAFiqyb4DvJNA",
    pkh: "tz2V1jhdHEHk1WdJyFjEqRKd1HSDXDHRs8RH",
  },
  {
    curve: "p256" as const,
    pk: "p2pk66NyfBBw8CNy6CqRKBnwMUz5XeTw4vGfPcQXNWFLvFkQcaLs6gj",
    pkh: "tz3e2DhEg6Hyvo8a68kj3RcQw4C9ywYaYC5P",
  },
];

describe("<RestoreLedger />", () => {
  test.each(CURVES)("success with $curve", async ({ curve, pk, pkh }) => {
    const user = userEvent.setup();
    getPkMock.mockResolvedValue({ pk, pkh });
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
        pk,
        address: { type: "implicit", pkh },
      }),
    ]);
  });

  test("rejects an account address that does not match the selected curve", async () => {
    const user = userEvent.setup();
    const ed25519 = CURVES[0];
    getPkMock.mockResolvedValue({ pk: ed25519.pk, pkh: ed25519.pkh });
    const { store } = render(fixture("secp256k1"));

    await act(() => user.click(screen.getByRole("button", { name: "Export Public Key" })));

    expect(mockToast).toHaveBeenCalledWith(
      expect.objectContaining({
        description:
          "Ledger error. The account address does not match the secp256k1 curve.",
        status: "error",
      })
    );
    expect(closeModalMock).not.toHaveBeenCalled();
    expect(store.getState().accounts.items).toEqual([]);
  });

  test("rejects a public key that does not match the account address", async () => {
    const user = userEvent.setup();
    const [curve] = CURVES;
    getPkMock.mockResolvedValue({
      pk: "edpkuDBhPULoNAoQbjDUo6pYdpY5o3DugXo1GAJVQGzGMGFyKUVcKN",
      pkh: curve.pkh,
    });
    const { store } = render(fixture("ed25519"));

    await act(() => user.click(screen.getByRole("button", { name: "Export Public Key" })));

    expect(mockToast).toHaveBeenCalledWith(
      expect.objectContaining({
        description: "Ledger error. The public key does not match the account address.",
        status: "error",
      })
    );
    expect(closeModalMock).not.toHaveBeenCalled();
    expect(store.getState().accounts.items).toEqual([]);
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
