import { mockNativeMultisigAccount } from "@amami/core";
import { type AmamiStore, makeStore } from "@amami/state";

import { NativeMultisigSetupWizardModal } from "./Wizard/NativeMultisigSetupWizardModal";
import {
  useNativeMultisigNeedsProof,
  useNativeMultisigRevealGuard,
} from "./useNativeMultisigRevealGuard";
import {
  act,
  dynamicModalContextMock,
  renderHook,
  waitFor,
} from "../../../mocks/testUtils";

const isAccountRevealedOnChainMock = vi.hoisted(() => vi.fn());

vi.mock("@amami/tezos", async () => ({
  ...(await vi.importActual("@amami/tezos")),
  isAccountRevealedOnChain: isAccountRevealedOnChainMock,
}));

let store: AmamiStore;

beforeEach(() => {
  vi.clearAllMocks();
  store = makeStore();
});

const renderGuard = (account: ReturnType<typeof mockNativeMultisigAccount>) =>
  renderHook(
    () => ({
      needsProof: useNativeMultisigNeedsProof(account),
      guard: useNativeMultisigRevealGuard(),
    }),
    { store }
  );

describe("useNativeMultisigRevealGuard", () => {
  it("opens the setup wizard when the multisig is not revealed on chain", async () => {
    const account = mockNativeMultisigAccount(0, { proof: undefined });
    isAccountRevealedOnChainMock.mockResolvedValue(false);
    const { result } = renderGuard(account);

    let allowed = true;
    await act(async () => {
      allowed = await result.current.guard.canOperate(account);
    });

    expect(allowed).toBe(false);
    expect(isAccountRevealedOnChainMock).toHaveBeenCalledWith(
      account.address.pkh,
      expect.anything()
    );
    const opened = dynamicModalContextMock.openWith.mock.calls.at(-1)!;
    expect(opened[0].type).toBe(NativeMultisigSetupWizardModal);
    expect(opened[0].props).toEqual({ initialAccount: account });
    expect(opened[1]).toEqual({ size: "md" });
    expect(result.current.needsProof).toBe(true);
  });

  it("allows operations and hides the prompt when the multisig is already revealed on chain", async () => {
    const account = mockNativeMultisigAccount(0, { proof: undefined });
    isAccountRevealedOnChainMock.mockResolvedValue(true);
    const { result } = renderGuard(account);

    let allowed = false;
    await act(async () => {
      allowed = await result.current.guard.canOperate(account);
    });

    expect(allowed).toBe(true);
    expect(dynamicModalContextMock.openWith).not.toHaveBeenCalled();
    await waitFor(() => expect(result.current.needsProof).toBe(false));
  });

  it("allows operations without querying the chain when the local proof exists", async () => {
    const account = mockNativeMultisigAccount(0, { proof: "BLsigProof" });
    const { result } = renderGuard(account);

    let allowed = false;
    await act(async () => {
      allowed = await result.current.guard.canOperate(account);
    });

    expect(allowed).toBe(true);
    expect(result.current.needsProof).toBe(false);
    expect(isAccountRevealedOnChainMock).not.toHaveBeenCalled();
    expect(dynamicModalContextMock.openWith).not.toHaveBeenCalled();
  });
});
